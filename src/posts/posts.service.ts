import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { BlocksService } from "../blocks/blocks.service";
import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  CreateCommentDto,
  CreatePostDto,
  CreateReactionDto,
  FeedQueryDto,
  PostScope,
  UpdatePostDto,
} from "./dto";

@Injectable()
export class PostsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly blocks: BlocksService,
    private readonly membership: MembershipService,
  ) {}

  async createPost(authorId: string, dto: CreatePostDto) {
    this.validateScope(dto);
    await this.membership.assertUserInLocation(authorId, {
      campusId: dto.campusId,
      dormId: dto.dormId,
      floorId: dto.floorId,
      moduleId: dto.moduleId,
    });

    const post = await this.database.post.create({
      data: {
        title: dto.title,
        content: dto.content,
        type: dto.type,
        scope: dto.scope,
        isAnonymous: dto.isAnonymous || false,
        imageUrls: dto.imageUrls || [],
        authorId,
        campusId: dto.campusId,
        dormId: dto.dormId,
        floorId: dto.floorId,
        moduleId: dto.moduleId,
      },
      include: this.getPostInclude(),
    });

    await this.awardPoints(authorId, "POST_CREATED", 10);

    return this.formatPost(post);
  }

  async getFeed(query: FeedQueryDto, userId?: string) {
    const limit = Number(query.limit) || 20;

    const where: Record<string, unknown> = {};

    if (query.scope) {
      where.scope = query.scope;
    }

    if (query.type) {
      where.type = query.type;
    }

    if (userId) {
      const hiddenAuthorIds = await this.blocks.getHiddenAuthorIds(userId);
      if (hiddenAuthorIds.length > 0) {
        where.authorId = { notIn: hiddenAuthorIds };
      }
    }

    if (query.moduleId) {
      where.moduleId = query.moduleId;
    } else if (query.floorId) {
      where.OR = [{ floorId: query.floorId }, { moduleId: { not: null } }];
    } else if (query.dormId) {
      where.dormId = query.dormId;
    } else if (query.campusId) {
      where.campusId = query.campusId;
    }

    if (query.cursor) {
      where.createdAt = { lt: new Date(query.cursor) };
    }

    const posts = await this.database.post.findMany({
      where,
      take: limit,
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      include: this.getPostInclude(),
    });

    return {
      posts: posts.map((post) => this.formatPost(post)),
      nextCursor:
        posts.length === limit ? posts.at(-1)?.createdAt.toISOString() : null,
    };
  }

  async getPostById(id: string) {
    const post = await this.database.post.findUnique({
      where: { id },
      include: {
        ...this.getPostInclude(),
        comments: {
          where: { parentId: null },
          include: {
            author: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                nickname: true,
                avatarUrl: true,
              },
            },
            replies: {
              include: {
                author: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    nickname: true,
                    avatarUrl: true,
                  },
                },
                _count: { select: { reactions: true } },
              },
            },
            _count: { select: { reactions: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    return this.formatPost(post);
  }

  async updatePost(id: string, userId: string, dto: UpdatePostDto) {
    const post = await this.database.post.findUnique({
      where: { id },
      select: { authorId: true },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    if (post.authorId !== userId) {
      throw new ForbiddenException("You can only edit your own posts");
    }

    return this.database.post.update({
      where: { id },
      data: dto,
      include: this.getPostInclude(),
    });
  }

  async deletePost(id: string, userId: string, isAdmin: boolean) {
    const post = await this.database.post.findUnique({
      where: { id },
      select: { authorId: true },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    if (post.authorId !== userId && !isAdmin) {
      throw new ForbiddenException("You can only delete your own posts");
    }

    await this.database.post.delete({ where: { id } });
    return { success: true };
  }

  async createComment(authorId: string, dto: CreateCommentDto) {
    const post = await this.database.post.findUnique({
      where: { id: dto.postId },
    });

    if (!post) {
      throw new NotFoundException("Post not found");
    }

    const comment = await this.database.comment.create({
      data: {
        content: dto.content,
        isAnonymous: dto.isAnonymous || false,
        authorId,
        postId: dto.postId,
        parentId: dto.parentId,
      },
      include: {
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            nickname: true,
            avatarUrl: true,
          },
        },
      },
    });

    await this.awardPoints(authorId, "COMMENT_ADDED", 5);

    return comment;
  }

  async deleteComment(id: string, userId: string, isAdmin: boolean) {
    const comment = await this.database.comment.findUnique({
      where: { id },
      select: { authorId: true },
    });

    if (!comment) {
      throw new NotFoundException("Comment not found");
    }

    if (comment.authorId !== userId && !isAdmin) {
      throw new ForbiddenException("You can only delete your own comments");
    }

    await this.database.comment.delete({ where: { id } });
    return { success: true };
  }

  async toggleReaction(userId: string, dto: CreateReactionDto) {
    if (!dto.postId && !dto.commentId) {
      throw new ForbiddenException("Must specify postId or commentId");
    }

    const existingReaction = await this.database.reaction.findFirst({
      where: {
        userId,
        postId: dto.postId || null,
        commentId: dto.commentId || null,
        emoji: dto.emoji,
      },
    });

    if (existingReaction) {
      await this.database.reaction.delete({
        where: { id: existingReaction.id },
      });
      return { action: "removed", emoji: dto.emoji };
    }

    await this.database.reaction.create({
      data: {
        emoji: dto.emoji,
        userId,
        postId: dto.postId,
        commentId: dto.commentId,
      },
    });

    return { action: "added", emoji: dto.emoji };
  }

  private getPostInclude() {
    return {
      author: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          nickname: true,
          avatarUrl: true,
        },
      },
      campus: { select: { id: true, name: true } },
      dorm: { select: { id: true, name: true } },
      floor: { select: { id: true, number: true } },
      module: { select: { id: true, name: true } },
      _count: { select: { comments: true, reactions: true } },
      reactions: {
        select: { emoji: true, userId: true },
        take: 100,
      },
    };
  }

  private formatPost(post: Record<string, unknown>) {
    const typedPost = post as {
      isAnonymous?: boolean;
      author?: Record<string, unknown>;
      reactions?: { emoji: string; userId: string }[];
      [key: string]: unknown;
    };

    if (typedPost.isAnonymous && typedPost.author) {
      typedPost.author = {
        id: "anonymous",
        firstName: "Anonymous",
        lastName: "User",
        nickname: null,
        avatarUrl: null,
      };
    }

    if (typedPost.reactions) {
      const reactionCounts: Record<string, number> = {};
      for (const r of typedPost.reactions) {
        reactionCounts[r.emoji] = (reactionCounts[r.emoji] || 0) + 1;
      }
      (typedPost as Record<string, unknown>).reactionSummary = reactionCounts;
    }

    return post;
  }

  private validateScope(dto: CreatePostDto) {
    switch (dto.scope) {
      case PostScope.CAMPUS: {
        if (!dto.campusId) {
          throw new ForbiddenException("campusId required");
        }
        break;
      }
      case PostScope.DORM: {
        if (!dto.dormId) {
          throw new ForbiddenException("dormId required");
        }
        break;
      }
      case PostScope.FLOOR: {
        if (!dto.floorId) {
          throw new ForbiddenException("floorId required");
        }
        break;
      }
      case PostScope.MODULE: {
        if (!dto.moduleId) {
          throw new ForbiddenException("moduleId required");
        }
        break;
      }
    }
  }

  private async awardPoints(userId: string, action: string, points: number) {
    await this.database.$transaction([
      this.database.pointLog.create({
        data: {
          userId,
          action: action as "POST_CREATED" | "COMMENT_ADDED",
          points,
        },
      }),
      this.database.user.update({
        where: { id: userId },
        data: { points: { increment: points } },
      }),
    ]);
  }
}
