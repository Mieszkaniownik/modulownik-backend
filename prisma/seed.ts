import {
  AlertStatus,
  AlertType,
  AttendeeStatus,
  BookingStatus,
  ChoreFrequency,
  ChoreStatus,
  ExpenseCategory,
  ExpenseType,
  FoodCategory,
  FoodStatus,
  GroupCategory,
  GroupRole,
  InvoiceStatus,
  IssueCategory,
  IssuePriority,
  IssueStatus,
  ItemCategory,
  ItemCondition,
  ListingType,
  NotificationType,
  PointAction,
  PostScope,
  PostType,
  PrismaClient,
  ReviewTargetType,
  ServiceCategory,
} from "@prisma/client";
import { hash } from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting seed...");

  // Clean up existing data in reverse order of dependencies
  console.log("🧹 Cleaning up existing data...");

  // Clean up community module data first
  await prisma.alertVerification.deleteMany();
  await prisma.localAlert.deleteMany();
  await prisma.groupEventAttendee.deleteMany();
  await prisma.groupEvent.deleteMany();
  await prisma.groupMessage.deleteMany();
  await prisma.groupMember.deleteMany();
  await prisma.communityGroup.deleteMany();
  await prisma.wishVote.deleteMany();
  await prisma.locationWish.deleteMany();
  await prisma.locationReview.deleteMany();
  await prisma.issueComment.deleteMany();
  await prisma.issueVote.deleteMany();
  await prisma.issue.deleteMany();
  await prisma.foodListing.deleteMany();
  await prisma.serviceReview.deleteMany();
  await prisma.serviceBooking.deleteMany();
  await prisma.serviceListing.deleteMany();
  await prisma.serviceProvider.deleteMany();

  // Clean up new module space data first
  await prisma.invoicePayment.deleteMany();
  await prisma.invoiceItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.settlement.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.expenseSplit.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.shoppingPurchase.deleteMany();
  await prisma.shoppingRotation.deleteMany();
  await prisma.shoppingItem.deleteMany();
  await prisma.shoppingList.deleteMany();
  await prisma.moduleMessage.deleteMany();
  await prisma.choreLog.deleteMany();
  await prisma.choreAssignment.deleteMany();
  await prisma.chore.deleteMany();

  // Clean up existing data
  await prisma.pointLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.report.deleteMany();
  await prisma.message.deleteMany();
  await prisma.chatParticipant.deleteMany();
  await prisma.chat.deleteMany();
  await prisma.marketItem.deleteMany();
  await prisma.eventAttendee.deleteMany();
  await prisma.event.deleteMany();
  await prisma.reaction.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.user.deleteMany();
  await prisma.room.deleteMany();
  await prisma.module.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.dorm.deleteMany();
  await prisma.campus.deleteMany();

  const password = await hash("password123", 10);

  // ==================== CREATE CAMPUS ====================
  console.log("🏫 Creating campuses...");

  const campusA = await prisma.campus.create({
    data: {
      name: "Campus A - Politechnika",
      description:
        "Main campus of Wrocław University of Science and Technology",
      latitude: 51.1079,
      longitude: 17.0385,
    },
  });

  const campusB = await prisma.campus.create({
    data: {
      name: "Campus B - Plac Grunwaldzki",
      description: "Secondary campus near Plac Grunwaldzki",
      latitude: 51.1123,
      longitude: 17.0594,
    },
  });

  // ==================== CREATE DORMS ====================
  console.log("🏠 Creating dorms...");

  const dormT19 = await prisma.dorm.create({
    data: {
      name: "T-19",
      address: "ul. Wittiga 6, 50-380 Wrocław",
      description: "One of the largest dorms at PWr",
      campusId: campusA.id,
      latitude: 51.1085,
      longitude: 17.0392,
    },
  });

  const dormT17 = await prisma.dorm.create({
    data: {
      name: "T-17",
      address: "ul. Wittiga 8, 50-380 Wrocław",
      description: "Modern dorm with great facilities",
      campusId: campusA.id,
      latitude: 51.1082,
      longitude: 17.0388,
    },
  });

  const dormT3 = await prisma.dorm.create({
    data: {
      name: "T-3",
      address: "ul. Wróblewskiego 3, 50-380 Wrocław",
      description: "Cozy dorm near the main campus",
      campusId: campusB.id,
      latitude: 51.1125,
      longitude: 17.0598,
    },
  });

  // ==================== CREATE FLOORS ====================
  console.log("🪜 Creating floors...");

  const floorsT19: Awaited<ReturnType<typeof prisma.floor.create>>[] = [];
  for (let i = 0; i <= 10; i++) {
    const floor = await prisma.floor.create({
      data: {
        number: i,
        description: i === 0 ? "Ground floor with common areas" : `Floor ${i}`,
        dormId: dormT19.id,
      },
    });
    floorsT19.push(floor);
  }

  const floorsT17: Awaited<ReturnType<typeof prisma.floor.create>>[] = [];
  for (let i = 0; i <= 8; i++) {
    const floor = await prisma.floor.create({
      data: {
        number: i,
        dormId: dormT17.id,
      },
    });
    floorsT17.push(floor);
  }

  const floorsT3: Awaited<ReturnType<typeof prisma.floor.create>>[] = [];
  for (let i = 0; i <= 5; i++) {
    const floor = await prisma.floor.create({
      data: {
        number: i,
        dormId: dormT3.id,
      },
    });
    floorsT3.push(floor);
  }

  // ==================== CREATE MODULES ====================
  console.log("📦 Creating modules...");

  const moduleA = await prisma.module.create({
    data: {
      name: "A",
      description: "Module A - West wing",
      floorId: floorsT19[3].id,
    },
  });

  const moduleB = await prisma.module.create({
    data: {
      name: "B",
      description: "Module B - East wing",
      floorId: floorsT19[3].id,
    },
  });

  const moduleC = await prisma.module.create({
    data: {
      name: "1",
      floorId: floorsT17[2].id,
    },
  });

  const moduleD = await prisma.module.create({
    data: {
      name: "2",
      floorId: floorsT17[2].id,
    },
  });

  // ==================== CREATE ROOMS ====================
  console.log("🚪 Creating rooms...");

  const rooms: Awaited<ReturnType<typeof prisma.room.create>>[] = [];

  for (let i = 1; i <= 10; i++) {
    const room = await prisma.room.create({
      data: {
        number: `30${i}`,
        capacity: i <= 5 ? 2 : 3,
        moduleId: moduleA.id,
      },
    });
    rooms.push(room);
  }

  for (let i = 11; i <= 20; i++) {
    const room = await prisma.room.create({
      data: {
        number: `3${i}`,
        capacity: 2,
        moduleId: moduleB.id,
      },
    });
    rooms.push(room);
  }

  // ==================== CREATE USERS ====================
  console.log("👤 Creating users...");

  const adminUser = await prisma.user.create({
    data: {
      email: "admin@modulownik.pl",
      passwordHash: password,
      firstName: "Admin",
      lastName: "Modułownik",
      nickname: "admin",
      isAdmin: true,
      isVerified: true,
      points: 1000,
      bio: "System administrator",
    },
  });

  const user1 = await prisma.user.create({
    data: {
      email: "jan.kowalski@student.pwr.edu.pl",
      passwordHash: password,
      firstName: "Jan",
      lastName: "Kowalski",
      nickname: "janek",
      studentId: "123456",
      faculty: "W4N - Informatyka",
      yearOfStudy: 3,
      isVerified: true,
      points: 250,
      roomId: rooms[0].id,
      bio: "Computer Science student, love gaming and programming",
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: "anna.nowak@student.pwr.edu.pl",
      passwordHash: password,
      firstName: "Anna",
      lastName: "Nowak",
      nickname: "ania",
      studentId: "234567",
      faculty: "W1 - Architektura",
      yearOfStudy: 2,
      isVerified: true,
      points: 180,
      roomId: rooms[1].id,
      bio: "Architecture student, interested in interior design",
    },
  });

  const user3 = await prisma.user.create({
    data: {
      email: "piotr.wisniewski@student.pwr.edu.pl",
      passwordHash: password,
      firstName: "Piotr",
      lastName: "Wiśniewski",
      nickname: "piotrek",
      studentId: "345678",
      faculty: "W8 - Mechaniczny",
      yearOfStudy: 4,
      isVerified: true,
      points: 420,
      roomId: rooms[2].id,
      bio: "Final year mechanical engineering student",
    },
  });

  const user4 = await prisma.user.create({
    data: {
      email: "maria.zielinska@student.pwr.edu.pl",
      passwordHash: password,
      firstName: "Maria",
      lastName: "Zielińska",
      nickname: "marysia",
      studentId: "456789",
      faculty: "W4N - Informatyka",
      yearOfStudy: 1,
      isVerified: true,
      points: 75,
      roomId: rooms[3].id,
    },
  });

  const user5 = await prisma.user.create({
    data: {
      email: "tomasz.kaczmarek@student.pwr.edu.pl",
      passwordHash: password,
      firstName: "Tomasz",
      lastName: "Kaczmarek",
      nickname: "tomek",
      studentId: "567890",
      faculty: "W2 - Budownictwo",
      yearOfStudy: 2,
      isVerified: false,
      points: 50,
      roomId: rooms[10].id,
    },
  });

  // ==================== CREATE POSTS ====================
  console.log("📝 Creating posts...");

  const post1 = await prisma.post.create({
    data: {
      title: "Welcome to T-19! 🎉",
      content:
        "Hey everyone! Welcome to the official T-19 community. This is your go-to place for announcements, events, and connecting with your neighbors. Feel free to introduce yourself in the comments!",
      type: PostType.ANNOUNCEMENT,
      scope: PostScope.DORM,
      isPinned: true,
      authorId: adminUser.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post2 = await prisma.post.create({
    data: {
      title: "Water outage tomorrow 💧",
      content:
        "⚠️ Scheduled water outage tomorrow (maintenance work) from 8 AM to 2 PM. Please store some water in advance. We apologize for the inconvenience.",
      type: PostType.WARNING,
      scope: PostScope.DORM,
      isPinned: true,
      authorId: adminUser.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post3 = await prisma.post.create({
    data: {
      title: "Looking for study buddy for algorithms",
      content:
        "Hey! I'm struggling with the dynamic programming section of the algorithms course. Looking for someone to study with, preferably someone who's ahead or has already passed the course. We could meet in the common room or someone's room. DM me!",
      type: PostType.QUESTION,
      scope: PostScope.FLOOR,
      authorId: user1.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post4 = await prisma.post.create({
    data: {
      title: "Movie night this Friday! 🎬",
      content:
        "Movie night in the common room this Friday at 8 PM! We're watching Dune Part 2. Bring your own snacks, I'll bring the popcorn! First come, first served for the couch spots 😄",
      type: PostType.SOCIAL,
      scope: PostScope.FLOOR,
      authorId: user2.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post5 = await prisma.post.create({
    data: {
      title: "Lost: Blue water bottle 🔵",
      content:
        "I lost my blue Nalgene water bottle somewhere in the building yesterday. It has a bunch of stickers on it. If you find it, please let me know! Reward: eternal gratitude + cookies 🍪",
      type: PostType.NOTICE,
      scope: PostScope.DORM,
      authorId: user4.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post6 = await prisma.post.create({
    data: {
      title: "Elevator out of order ⚠️",
      content:
        "The main elevator is currently out of order. Technician has been called and should arrive tomorrow. Please use the stairs. Sorry for the inconvenience!",
      type: PostType.WARNING,
      scope: PostScope.DORM,
      authorId: adminUser.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post7 = await prisma.post.create({
    data: {
      title: "Anyone up for basketball? 🏀",
      content:
        "Looking for people to play some basketball this weekend. There's a court near the dorm. Doesn't matter if you're good or bad, just want to have fun! Drop a comment if interested.",
      type: PostType.SOCIAL,
      scope: PostScope.DORM,
      authorId: user3.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post8 = await prisma.post.create({
    data: {
      title: "WiFi issues on floor 3?",
      content:
        "Is anyone else experiencing slow WiFi on floor 3? My connection keeps dropping. Wanted to check if it's just my room or a wider issue before reporting to IT.",
      type: PostType.QUESTION,
      scope: PostScope.FLOOR,
      authorId: user1.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post9 = await prisma.post.create({
    data: {
      title: "Found: Set of keys 🔑",
      content:
        "Found a set of keys near the entrance of T-19. Has a red keychain with what looks like a car key and two other keys. Come to room 303 to claim them!",
      type: PostType.NOTICE,
      scope: PostScope.DORM,
      authorId: user2.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post10 = await prisma.post.create({
    data: {
      title: "Quiet hours reminder 🤫",
      content:
        "Friendly reminder that quiet hours are from 10 PM to 7 AM. Let's be respectful of our neighbors, especially during exam season. Thanks!",
      type: PostType.ANNOUNCEMENT,
      scope: PostScope.MODULE,
      authorId: user3.id,
      moduleId: moduleA.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post11 = await prisma.post.create({
    data: {
      title: "Cooking club forming! 👨‍🍳",
      content:
        "I'm thinking of starting a cooking club where we meet once a week to cook together. We could rotate who picks the recipe. Anyone interested? Comment below!",
      type: PostType.SOCIAL,
      scope: PostScope.DORM,
      authorId: user2.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const post12 = await prisma.post.create({
    data: {
      title: "Campus shuttle schedule change 🚌",
      content:
        "Starting next week, the campus shuttle will run every 15 minutes instead of every 20 minutes during peak hours (7-9 AM and 4-6 PM). Great news for commuters!",
      type: PostType.ANNOUNCEMENT,
      scope: PostScope.CAMPUS,
      isPinned: true,
      authorId: adminUser.id,
      campusId: campusA.id,
    },
  });

  // ==================== CREATE COMMENTS ====================
  console.log("💬 Creating comments...");

  await prisma.comment.createMany({
    data: [
      // Comments on post1 (Welcome)
      {
        content: "Thanks for the warm welcome! Excited to be here 🎉",
        authorId: user1.id,
        postId: post1.id,
      },
      {
        content: "Hi everyone! Room 305 here, feel free to knock!",
        authorId: user4.id,
        postId: post1.id,
      },
      // Comments on post2 (Water outage)
      {
        content: "Thanks for the heads up! Will fill some bottles tonight.",
        authorId: user1.id,
        postId: post2.id,
      },
      {
        content: "Does this affect all floors?",
        authorId: user3.id,
        postId: post2.id,
      },
      {
        content: "Yes, the entire building will be affected.",
        authorId: adminUser.id,
        postId: post2.id,
      },
      // Comments on post3 (Study buddy)
      {
        content: "I can help with DP! I got an A last semester. DM me!",
        authorId: user3.id,
        postId: post3.id,
      },
      {
        content: "Count me in too! I'm also struggling with graphs.",
        authorId: user4.id,
        postId: post3.id,
      },
      // Comments on post4 (Movie night)
      {
        content: "I'll bring some chips! 🍿",
        authorId: user1.id,
        postId: post4.id,
      },
      {
        content: "Can't wait! Is there space for 2 more?",
        authorId: user3.id,
        postId: post4.id,
      },
      {
        content: "Yes! The more the merrier 😊",
        authorId: user2.id,
        postId: post4.id,
      },
      // Comments on post5 (Lost bottle)
      {
        content: "I think I saw one in the laundry room!",
        authorId: user2.id,
        postId: post5.id,
      },
      {
        content: "OMG yes that's it! Thank you so much! 🙏",
        authorId: user4.id,
        postId: post5.id,
      },
      // Comments on post7 (Basketball)
      {
        content: "I'm in! Saturday afternoon works?",
        authorId: user1.id,
        postId: post7.id,
      },
      {
        content: "Saturday works for me too! Around 3 PM?",
        authorId: user5.id,
        postId: post7.id,
      },
      {
        content: "Perfect! See you guys there! 🏀",
        authorId: user3.id,
        postId: post7.id,
      },
      // Comments on post8 (WiFi)
      {
        content: "Same here! Room 302, super slow since yesterday.",
        authorId: user2.id,
        postId: post8.id,
      },
      {
        content: "I'll report it to IT. Thanks for confirming!",
        authorId: user1.id,
        postId: post8.id,
      },
      // Comments on post11 (Cooking club)
      {
        content: "Love this idea! I can make a mean carbonara 🍝",
        authorId: user1.id,
        postId: post11.id,
      },
      {
        content: "I'm in! Can we do vegetarian options sometimes?",
        authorId: user4.id,
        postId: post11.id,
      },
      {
        content: "Absolutely! Let's make a group chat for this.",
        authorId: user2.id,
        postId: post11.id,
      },
    ],
  });

  // ==================== CREATE REACTIONS ====================
  console.log("👍 Creating reactions...");

  await prisma.reaction.createMany({
    data: [
      // Reactions on post1 (Welcome)
      { emoji: "👍", userId: user1.id, postId: post1.id },
      { emoji: "❤️", userId: user2.id, postId: post1.id },
      { emoji: "🎉", userId: user3.id, postId: post1.id },
      { emoji: "🎉", userId: user4.id, postId: post1.id },
      { emoji: "👍", userId: user5.id, postId: post1.id },
      // Reactions on post2 (Water outage)
      { emoji: "⚠️", userId: user1.id, postId: post2.id },
      { emoji: "👍", userId: user3.id, postId: post2.id },
      // Reactions on post3 (Study buddy)
      { emoji: "👍", userId: user2.id, postId: post3.id },
      { emoji: "💪", userId: user4.id, postId: post3.id },
      // Reactions on post4 (Movie night)
      { emoji: "🎬", userId: user1.id, postId: post4.id },
      { emoji: "❤️", userId: user3.id, postId: post4.id },
      { emoji: "🎉", userId: user4.id, postId: post4.id },
      { emoji: "🍿", userId: user5.id, postId: post4.id },
      // Reactions on post5 (Lost bottle)
      { emoji: "👀", userId: user2.id, postId: post5.id },
      { emoji: "🙏", userId: user1.id, postId: post5.id },
      // Reactions on post6 (Elevator)
      { emoji: "😢", userId: user4.id, postId: post6.id },
      { emoji: "👍", userId: user2.id, postId: post6.id },
      // Reactions on post7 (Basketball)
      { emoji: "🏀", userId: user1.id, postId: post7.id },
      { emoji: "💪", userId: user2.id, postId: post7.id },
      { emoji: "🏀", userId: user5.id, postId: post7.id },
      // Reactions on post9 (Found keys)
      { emoji: "👏", userId: user1.id, postId: post9.id },
      { emoji: "❤️", userId: user4.id, postId: post9.id },
      // Reactions on post11 (Cooking club)
      { emoji: "🍳", userId: user1.id, postId: post11.id },
      { emoji: "❤️", userId: user3.id, postId: post11.id },
      { emoji: "🎉", userId: user4.id, postId: post11.id },
      { emoji: "👨‍🍳", userId: user5.id, postId: post11.id },
      // Reactions on post12 (Campus shuttle)
      { emoji: "🎉", userId: user1.id, postId: post12.id },
      { emoji: "👍", userId: user2.id, postId: post12.id },
      { emoji: "🚌", userId: user3.id, postId: post12.id },
    ],
  });

  // ==================== CREATE EVENTS ====================
  console.log("📅 Creating events...");

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const event1 = await prisma.event.create({
    data: {
      title: "T-19 Welcome Party 🎊",
      description:
        "Join us for the official welcome party! Free snacks and drinks. Meet your neighbors and make new friends. DJ starts at 9 PM!",
      startTime: nextWeek,
      endTime: new Date(nextWeek.getTime() + 4 * 60 * 60 * 1000),
      location: "T-19 Common Room, Ground Floor",
      maxAttendees: 50,
      scope: PostScope.DORM,
      creatorId: adminUser.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const event2 = await prisma.event.create({
    data: {
      title: "Study Group: Calculus II 📐",
      description:
        "Weekly study session for Calculus II. Bring your notes and questions. We'll work through problem sets together.",
      startTime: tomorrow,
      endTime: new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000),
      location: "Room 305, Module A",
      maxAttendees: 8,
      scope: PostScope.FLOOR,
      creatorId: user1.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const event3 = await prisma.event.create({
    data: {
      title: "FIFA Tournament ⚽🎮",
      description:
        "Bring your A-game! Single elimination tournament. Winner gets bragging rights and a mystery prize. Sign up in comments!",
      startTime: new Date(nextWeek.getTime() + 2 * 24 * 60 * 60 * 1000),
      endTime: new Date(
        nextWeek.getTime() + 2 * 24 * 60 * 60 * 1000 + 5 * 60 * 60 * 1000,
      ),
      location: "Gaming Room, T-19",
      maxAttendees: 16,
      scope: PostScope.DORM,
      creatorId: user3.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const event4 = await prisma.event.create({
    data: {
      title: "Cooking Night: Italian Edition 🍝",
      description:
        "Learn to make authentic pasta from scratch! Ingredients provided. Vegetarian options available. Let's cook together!",
      startTime: new Date(nextWeek.getTime() + 4 * 24 * 60 * 60 * 1000),
      endTime: new Date(
        nextWeek.getTime() + 4 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000,
      ),
      location: "Shared Kitchen, Floor 3",
      maxAttendees: 10,
      scope: PostScope.FLOOR,
      creatorId: user2.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const event5 = await prisma.event.create({
    data: {
      title: "Morning Yoga Session 🧘",
      description:
        "Start your day right! Beginner-friendly yoga session. Mats provided. Wear comfortable clothes.",
      startTime: new Date(tomorrow.getTime() + 7 * 60 * 60 * 1000), // 7 AM tomorrow
      endTime: new Date(tomorrow.getTime() + 8 * 60 * 60 * 1000),
      location: "Rooftop Terrace, T-19",
      maxAttendees: 15,
      scope: PostScope.DORM,
      creatorId: user2.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const event6 = await prisma.event.create({
    data: {
      title: "Board Games Night 🎲",
      description:
        "Catan, Ticket to Ride, Codenames, and more! BYOB (Bring Your Own Board game) or play with ours.",
      startTime: new Date(nextWeek.getTime() + 5 * 24 * 60 * 60 * 1000),
      endTime: new Date(
        nextWeek.getTime() + 5 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000,
      ),
      location: "Common Room, T-17",
      maxAttendees: 20,
      scope: PostScope.DORM,
      creatorId: user3.id,
      dormId: dormT17.id,
      campusId: campusA.id,
    },
  });

  const event7 = await prisma.event.create({
    data: {
      title: "Campus Job Fair 💼",
      description:
        "Meet recruiters from top tech companies! Bring your CV. Professional attire recommended.",
      startTime: nextMonth,
      endTime: new Date(nextMonth.getTime() + 6 * 60 * 60 * 1000),
      location: "Main Hall, Campus A",
      maxAttendees: 200,
      scope: PostScope.CAMPUS,
      creatorId: adminUser.id,
      campusId: campusA.id,
    },
  });

  const event8 = await prisma.event.create({
    data: {
      title: "Module A Cleanup Day 🧹",
      description:
        "Let's keep our module clean! Cleaning supplies provided. Pizza afterwards!",
      startTime: new Date(nextWeek.getTime() + 6 * 24 * 60 * 60 * 1000),
      endTime: new Date(
        nextWeek.getTime() + 6 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000,
      ),
      location: "Module A, Floor 3",
      maxAttendees: 12,
      scope: PostScope.MODULE,
      creatorId: user1.id,
      moduleId: moduleA.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  // Past event for history
  const event9 = await prisma.event.create({
    data: {
      title: "Welcome Week BBQ 🍖",
      description: "The annual welcome week BBQ was a huge success!",
      startTime: lastWeek,
      endTime: new Date(lastWeek.getTime() + 4 * 60 * 60 * 1000),
      location: "T-19 Garden",
      maxAttendees: 80,
      scope: PostScope.DORM,
      creatorId: adminUser.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const event10 = await prisma.event.create({
    data: {
      title: "Movie Night: Interstellar 🚀",
      description:
        "Outdoor movie screening! Bring blankets and snacks. Popcorn provided.",
      startTime: new Date(nextWeek.getTime() + 3 * 24 * 60 * 60 * 1000),
      endTime: new Date(
        nextWeek.getTime() + 3 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000,
      ),
      location: "Courtyard, T-19",
      maxAttendees: 40,
      scope: PostScope.DORM,
      creatorId: user2.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  // Event attendees
  await prisma.eventAttendee.createMany({
    data: [
      { userId: user1.id, eventId: event1.id, status: AttendeeStatus.GOING },
      { userId: user2.id, eventId: event1.id, status: AttendeeStatus.GOING },
      { userId: user3.id, eventId: event1.id, status: AttendeeStatus.GOING },
      {
        userId: user4.id,
        eventId: event1.id,
        status: AttendeeStatus.INTERESTED,
      },
      { userId: user2.id, eventId: event2.id, status: AttendeeStatus.GOING },
      { userId: user3.id, eventId: event2.id, status: AttendeeStatus.GOING },
      { userId: user1.id, eventId: event3.id, status: AttendeeStatus.GOING },
      { userId: user5.id, eventId: event3.id, status: AttendeeStatus.GOING },
      { userId: user1.id, eventId: event4.id, status: AttendeeStatus.GOING },
      { userId: user3.id, eventId: event4.id, status: AttendeeStatus.GOING },
      { userId: user4.id, eventId: event4.id, status: AttendeeStatus.GOING },
      { userId: user1.id, eventId: event5.id, status: AttendeeStatus.GOING },
      { userId: user2.id, eventId: event5.id, status: AttendeeStatus.GOING },
      { userId: user3.id, eventId: event6.id, status: AttendeeStatus.GOING },
      { userId: user1.id, eventId: event7.id, status: AttendeeStatus.GOING },
      { userId: user2.id, eventId: event7.id, status: AttendeeStatus.GOING },
      { userId: user3.id, eventId: event7.id, status: AttendeeStatus.GOING },
      { userId: user4.id, eventId: event7.id, status: AttendeeStatus.GOING },
      { userId: user5.id, eventId: event7.id, status: AttendeeStatus.GOING },
      { userId: user1.id, eventId: event8.id, status: AttendeeStatus.GOING },
      { userId: user2.id, eventId: event8.id, status: AttendeeStatus.GOING },
      // Past event attendees
      { userId: user1.id, eventId: event9.id, status: AttendeeStatus.GOING },
      { userId: user2.id, eventId: event9.id, status: AttendeeStatus.GOING },
      { userId: user3.id, eventId: event9.id, status: AttendeeStatus.GOING },
      { userId: user4.id, eventId: event9.id, status: AttendeeStatus.GOING },
      { userId: user5.id, eventId: event9.id, status: AttendeeStatus.GOING },
      {
        userId: adminUser.id,
        eventId: event9.id,
        status: AttendeeStatus.GOING,
      },
      { userId: user1.id, eventId: event10.id, status: AttendeeStatus.GOING },
      { userId: user2.id, eventId: event10.id, status: AttendeeStatus.GOING },
      {
        userId: user3.id,
        eventId: event10.id,
        status: AttendeeStatus.INTERESTED,
      },
    ],
  });

  // ==================== CREATE MARKETPLACE ====================
  console.log("🛒 Creating marketplace items...");

  await prisma.marketItem.createMany({
    data: [
      {
        title: "IKEA Desk Lamp",
        description:
          "White IKEA TERTIAL desk lamp, works perfectly. Adjustable arm. Great for studying!",
        price: 25,
        category: ItemCategory.FURNITURE,
        condition: ItemCondition.GOOD,
        listingType: ListingType.SELL,
        scope: PostScope.DORM,
        sellerId: user1.id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Free Rice Cooker",
        description:
          "Small rice cooker (3 cups), giving away for free! Moving out and can't take it with me.",
        category: ItemCategory.KITCHEN,
        condition: ItemCondition.FAIR,
        listingType: ListingType.GIVE_AWAY,
        scope: PostScope.FLOOR,
        sellerId: user2.id,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Gaming Chair - Like New",
        description:
          "Racer-style gaming chair in black/red. Bought 3 months ago, selling because I got a new one. Very comfortable!",
        price: 150,
        category: ItemCategory.FURNITURE,
        condition: ItemCondition.LIKE_NEW,
        listingType: ListingType.SELL,
        scope: PostScope.DORM,
        sellerId: user3.id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Mini Fridge",
        description:
          "50L mini fridge, perfect for a dorm room. Works great, some minor scratches on the side.",
        price: 80,
        category: ItemCategory.ELECTRONICS,
        condition: ItemCondition.GOOD,
        listingType: ListingType.SELL,
        scope: PostScope.DORM,
        sellerId: user1.id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Textbooks - Computer Science Bundle",
        description:
          "Algorithms (CLRS), Clean Code, Design Patterns. All in good condition. Selling as a bundle.",
        price: 60,
        category: ItemCategory.BOOKS,
        condition: ItemCondition.GOOD,
        listingType: ListingType.SELL,
        scope: PostScope.CAMPUS,
        sellerId: user1.id,
        campusId: campusA.id,
      },
      {
        title: "Electric Kettle",
        description:
          "1.7L stainless steel electric kettle. Boils water in under 3 minutes!",
        price: 20,
        category: ItemCategory.KITCHEN,
        condition: ItemCondition.GOOD,
        listingType: ListingType.SELL,
        scope: PostScope.FLOOR,
        sellerId: user4.id,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Free Hangers (20 pcs)",
        description:
          "Plastic hangers, assorted colors. Free to whoever needs them!",
        category: ItemCategory.OTHER,
        condition: ItemCondition.FAIR,
        listingType: ListingType.GIVE_AWAY,
        scope: PostScope.FLOOR,
        sellerId: user2.id,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: 'Monitor 24" Full HD',
        description:
          'Dell 24" Full HD monitor, 75Hz, HDMI + DisplayPort. Perfect for dual monitor setup!',
        price: 200,
        category: ItemCategory.ELECTRONICS,
        condition: ItemCondition.GOOD,
        listingType: ListingType.SELL,
        scope: PostScope.DORM,
        sellerId: user3.id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Looking for: Standing Desk",
        description:
          "Looking for a standing desk or desk converter. Budget: up to 150 PLN.",
        category: ItemCategory.FURNITURE,
        condition: ItemCondition.GOOD,
        listingType: ListingType.WANTED,
        scope: PostScope.DORM,
        sellerId: user5.id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Microwave Oven",
        description:
          "700W microwave, works perfectly. Includes turntable plate.",
        price: 40,
        category: ItemCategory.KITCHEN,
        condition: ItemCondition.GOOD,
        listingType: ListingType.SELL,
        scope: PostScope.FLOOR,
        sellerId: user3.id,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Bluetooth Speaker JBL",
        description:
          "JBL Flip 5, waterproof, great sound. Selling because I got a bigger one.",
        price: 180,
        category: ItemCategory.ELECTRONICS,
        condition: ItemCondition.LIKE_NEW,
        listingType: ListingType.SELL,
        scope: PostScope.CAMPUS,
        sellerId: user2.id,
        campusId: campusA.id,
      },
      {
        title: "Architecture Drawing Set",
        description:
          "Professional architecture drawing set: T-square, triangles, compass, templates. Great for W1 students!",
        price: 75,
        category: ItemCategory.OTHER,
        condition: ItemCondition.GOOD,
        listingType: ListingType.SELL,
        scope: PostScope.CAMPUS,
        sellerId: user2.id,
        campusId: campusA.id,
      },
    ],
  });

  // ==================== CREATE CHATS ====================
  console.log("💭 Creating chats...");

  const chat1 = await prisma.chat.create({
    data: { name: "Floor 3 Module A", isGroup: true },
  });
  await prisma.chatParticipant.createMany({
    data: [
      { userId: user1.id, chatId: chat1.id, isAdmin: true },
      { userId: user2.id, chatId: chat1.id },
      { userId: user3.id, chatId: chat1.id },
      { userId: user4.id, chatId: chat1.id },
    ],
  });

  await prisma.message.createMany({
    data: [
      {
        content: "Hey everyone! Welcome to the floor group chat 👋",
        chatId: chat1.id,
        senderId: user1.id,
      },
      {
        content: "Hi! Nice to meet you all 😊",
        chatId: chat1.id,
        senderId: user2.id,
      },
      {
        content: "Anyone have a spare HDMI cable?",
        chatId: chat1.id,
        senderId: user3.id,
      },
      {
        content: "I do! Come by room 303",
        chatId: chat1.id,
        senderId: user1.id,
      },
      {
        content: "Thanks! On my way!",
        chatId: chat1.id,
        senderId: user3.id,
      },
    ],
  });

  // Study group chat
  const chat2 = await prisma.chat.create({
    data: { name: "Algorithms Study Group", isGroup: true },
  });
  await prisma.chatParticipant.createMany({
    data: [
      { userId: user1.id, chatId: chat2.id, isAdmin: true },
      { userId: user3.id, chatId: chat2.id },
      { userId: user4.id, chatId: chat2.id },
    ],
  });

  await prisma.message.createMany({
    data: [
      {
        content: "Alright team, let's crush this exam! 💪",
        chatId: chat2.id,
        senderId: user1.id,
      },
      {
        content: "I made some notes on graph algorithms, sharing here soon",
        chatId: chat2.id,
        senderId: user3.id,
      },
      {
        content: "That would be super helpful!",
        chatId: chat2.id,
        senderId: user4.id,
      },
    ],
  });

  // Direct message chat
  const chat3 = await prisma.chat.create({
    data: { isGroup: false },
  });
  await prisma.chatParticipant.createMany({
    data: [
      { userId: user1.id, chatId: chat3.id },
      { userId: user2.id, chatId: chat3.id },
    ],
  });

  await prisma.message.createMany({
    data: [
      {
        content: "Hey, thanks for organizing the movie night!",
        chatId: chat3.id,
        senderId: user1.id,
      },
      {
        content: "No problem! It was fun! We should do it again soon",
        chatId: chat3.id,
        senderId: user2.id,
      },
    ],
  });

  // Cooking club chat
  const chat4 = await prisma.chat.create({
    data: { name: "Cooking Club 👨‍🍳", isGroup: true },
  });
  await prisma.chatParticipant.createMany({
    data: [
      { userId: user2.id, chatId: chat4.id, isAdmin: true },
      { userId: user1.id, chatId: chat4.id },
      { userId: user4.id, chatId: chat4.id },
    ],
  });

  await prisma.message.createMany({
    data: [
      {
        content: "Welcome to the cooking club! 🍳",
        chatId: chat4.id,
        senderId: user2.id,
      },
      {
        content: "So excited for this! What should we make first?",
        chatId: chat4.id,
        senderId: user4.id,
      },
      {
        content: "How about something simple like pasta?",
        chatId: chat4.id,
        senderId: user1.id,
      },
      {
        content: "Perfect! I'll get the ingredients for Saturday!",
        chatId: chat4.id,
        senderId: user2.id,
      },
    ],
  });

  // ==================== CREATE POINT LOGS ====================
  console.log("⭐ Creating point logs...");

  await prisma.pointLog.createMany({
    data: [
      // User 1 (Jan) - 250 points
      { points: 10, action: PointAction.POST_CREATED, userId: user1.id },
      { points: 10, action: PointAction.POST_CREATED, userId: user1.id },
      { points: 10, action: PointAction.POST_CREATED, userId: user1.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user1.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user1.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user1.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user1.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user1.id },
      { points: 15, action: PointAction.EVENT_CREATED, userId: user1.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user1.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user1.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user1.id },
      { points: 50, action: PointAction.DAILY_LOGIN, userId: user1.id },
      { points: 50, action: PointAction.PROFILE_COMPLETED, userId: user1.id },

      // User 2 (Anna) - 180 points
      { points: 10, action: PointAction.POST_CREATED, userId: user2.id },
      { points: 10, action: PointAction.POST_CREATED, userId: user2.id },
      { points: 10, action: PointAction.POST_CREATED, userId: user2.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user2.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user2.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user2.id },
      { points: 15, action: PointAction.EVENT_CREATED, userId: user2.id },
      { points: 15, action: PointAction.EVENT_CREATED, userId: user2.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user2.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user2.id },
      { points: 20, action: PointAction.ITEM_GIVEN, userId: user2.id },
      { points: 50, action: PointAction.PROFILE_COMPLETED, userId: user2.id },

      // User 3 (Piotr) - 420 points (highest regular user)
      { points: 10, action: PointAction.POST_CREATED, userId: user3.id },
      { points: 10, action: PointAction.POST_CREATED, userId: user3.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user3.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user3.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user3.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user3.id },
      { points: 15, action: PointAction.EVENT_CREATED, userId: user3.id },
      { points: 15, action: PointAction.EVENT_CREATED, userId: user3.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user3.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user3.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user3.id },
      { points: 50, action: PointAction.DAILY_LOGIN, userId: user3.id },
      { points: 50, action: PointAction.DAILY_LOGIN, userId: user3.id },
      { points: 50, action: PointAction.DAILY_LOGIN, userId: user3.id },
      { points: 50, action: PointAction.PROFILE_COMPLETED, userId: user3.id },
      { points: 100, action: PointAction.HELPFUL_ANSWER, userId: user3.id },

      // User 4 (Maria) - 75 points (new user)
      { points: 10, action: PointAction.POST_CREATED, userId: user4.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user4.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user4.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user4.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user4.id },
      { points: 30, action: PointAction.PROFILE_COMPLETED, userId: user4.id },

      // User 5 (Tomasz) - 50 points (unverified)
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user5.id },
      { points: 5, action: PointAction.COMMENT_ADDED, userId: user5.id },
      { points: 20, action: PointAction.ITEM_SOLD, userId: user5.id },
      { points: 20, action: PointAction.DAILY_LOGIN, userId: user5.id },

      // Admin
      { points: 100, action: PointAction.HELPFUL_ANSWER, userId: adminUser.id },
      { points: 100, action: PointAction.HELPFUL_ANSWER, userId: adminUser.id },
      { points: 100, action: PointAction.HELPFUL_ANSWER, userId: adminUser.id },
      {
        points: 100,
        action: PointAction.REPORT_VERIFIED,
        userId: adminUser.id,
      },
      {
        points: 100,
        action: PointAction.REPORT_VERIFIED,
        userId: adminUser.id,
      },
    ],
  });

  // ==================== CREATE NOTIFICATIONS ====================
  console.log("🔔 Creating notifications...");

  await prisma.notification.createMany({
    data: [
      {
        type: NotificationType.NEW_COMMENT,
        title: "New comment",
        message: "Piotr commented on your post 'Looking for study buddy'",
        userId: user1.id,
        isRead: true,
      },
      {
        type: NotificationType.NEW_COMMENT,
        title: "New reply",
        message: "Maria also replied to your study post!",
        userId: user1.id,
        isRead: false,
      },
      {
        type: NotificationType.EVENT_REMINDER,
        title: "Event reminder",
        message: "T-19 Welcome Party is happening in 2 days!",
        userId: user1.id,
        isRead: false,
      },
      {
        type: NotificationType.NEW_REACTION,
        title: "Post reactions",
        message: "Your post received 5 new reactions! 🎉",
        userId: adminUser.id,
        isRead: true,
      },
      {
        type: NotificationType.ITEM_INQUIRY,
        title: "Marketplace inquiry",
        message: "Someone is interested in your IKEA Desk Lamp",
        userId: user1.id,
        isRead: false,
      },
      {
        type: NotificationType.NEW_MESSAGE,
        title: "New message",
        message: "You have a new message from Anna",
        userId: user1.id,
        isRead: false,
      },
      {
        type: NotificationType.ANNOUNCEMENT,
        title: "Event update",
        message: "Study Group session time has been updated",
        userId: user2.id,
        isRead: false,
      },
      {
        type: NotificationType.SYSTEM,
        title: "Welcome!",
        message: "Welcome to Modułownik! Complete your profile to earn points.",
        userId: user2.id,
        isRead: true,
      },
      {
        type: NotificationType.POINTS_EARNED,
        title: "Points earned",
        message: "You earned 50 points for daily login! 🌟",
        userId: user3.id,
        isRead: false,
      },
      {
        type: NotificationType.POINTS_EARNED,
        title: "Achievement unlocked",
        message: "Congratulations! You earned 100 points for a helpful answer!",
        userId: user3.id,
        isRead: false,
      },
    ],
  });

  // ==================== MODULE SPACE FEATURES ====================
  console.log("🏠 Creating module space data...");

  // Date helpers
  const today = new Date();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // ==================== CHORES ====================
  console.log("🧹 Creating chores...");

  const chore1 = await prisma.chore.create({
    data: {
      name: "Kitchen Cleanup",
      description: "Clean the shared kitchen - dishes, counters, and stove",
      frequency: ChoreFrequency.DAILY,
      points: 15,
      moduleId: moduleA.id,
      createdById: user1.id,
    },
  });

  const chore2 = await prisma.chore.create({
    data: {
      name: "Bathroom Cleaning",
      description: "Deep clean the bathroom - toilet, sink, shower, and floor",
      frequency: ChoreFrequency.WEEKLY,
      points: 25,
      moduleId: moduleA.id,
      createdById: user1.id,
    },
  });

  const chore3 = await prisma.chore.create({
    data: {
      name: "Take Out Trash",
      description: "Empty all trash bins and take bags to the dumpster",
      frequency: ChoreFrequency.BIWEEKLY,
      points: 10,
      moduleId: moduleA.id,
      createdById: user2.id,
    },
  });

  // Chore Assignments (with required startDate)
  await prisma.choreAssignment.createMany({
    data: [
      { choreId: chore1.id, userId: user1.id, order: 0, startDate: today },
      { choreId: chore1.id, userId: user2.id, order: 1, startDate: today },
      { choreId: chore2.id, userId: user2.id, order: 0, startDate: today },
      { choreId: chore2.id, userId: user3.id, order: 1, startDate: today },
      { choreId: chore3.id, userId: user3.id, order: 0, startDate: today },
    ],
  });

  // Chore Logs
  await prisma.choreLog.createMany({
    data: [
      {
        choreId: chore1.id,
        userId: user1.id,
        status: ChoreStatus.COMPLETED,
        scheduledAt: yesterday,
        completedAt: yesterday,
        notes: "Kitchen is sparkling! 🌟",
      },
      {
        choreId: chore2.id,
        userId: user2.id,
        status: ChoreStatus.COMPLETED,
        scheduledAt: weekAgo,
        completedAt: weekAgo,
      },
    ],
  });

  // Module Messages
  await prisma.moduleMessage.createMany({
    data: [
      {
        content:
          "Hey everyone! Can we please remember to clean up after cooking?",
        isAnonymous: true,
        moduleId: moduleA.id,
        authorId: user2.id,
      },
      {
        content: "Anyone interested in setting up a movie night rotation?",
        isAnonymous: false,
        moduleId: moduleA.id,
        authorId: user3.id,
      },
    ],
  });

  // ==================== SHOPPING ====================
  console.log("🛒 Creating shopping lists...");

  const shoppingList1 = await prisma.shoppingList.create({
    data: {
      name: "Weekly Groceries",
      moduleId: moduleA.id,
    },
  });

  // Shopping Items (without category and notes which don't exist in schema)
  await prisma.shoppingItem.createMany({
    data: [
      {
        shoppingListId: shoppingList1.id,
        name: "Milk",
        quantity: 2,
        unit: "L",
        estimatedPrice: 8.0,
        addedById: user1.id,
      },
      {
        shoppingListId: shoppingList1.id,
        name: "Bread",
        quantity: 2,
        unit: "loaf",
        estimatedPrice: 5.0,
        addedById: user1.id,
        isPurchased: true,
        purchasedById: user2.id,
        purchasedAt: yesterday,
      },
      {
        shoppingListId: shoppingList1.id,
        name: "Eggs",
        quantity: 12,
        unit: "pcs",
        estimatedPrice: 15.0,
        addedById: user2.id,
      },
      {
        shoppingListId: shoppingList1.id,
        name: "Coffee",
        quantity: 1,
        unit: "pack",
        estimatedPrice: 25.0,
        addedById: user1.id,
      },
    ],
  });

  // Shopping Rotation (uses shoppingListId, not moduleId)
  await prisma.shoppingRotation.createMany({
    data: [
      {
        shoppingListId: shoppingList1.id,
        userId: user1.id,
        order: 0,
        isCurrentTurn: true,
      },
      {
        shoppingListId: shoppingList1.id,
        userId: user2.id,
        order: 1,
        isCurrentTurn: false,
      },
      {
        shoppingListId: shoppingList1.id,
        userId: user3.id,
        order: 2,
        isCurrentTurn: false,
      },
    ],
  });

  // Shopping Purchases (uses userId not purchasedById, has itemCount not notes)
  await prisma.shoppingPurchase.create({
    data: {
      shoppingListId: shoppingList1.id,
      userId: user2.id,
      totalAmount: 45.5,
      itemCount: 3,
    },
  });

  // ==================== FINANCE ====================
  console.log("💰 Creating expenses and finance data...");

  const expense1 = await prisma.expense.create({
    data: {
      moduleId: moduleA.id,
      paidById: user1.id,
      amount: 150.0,
      title: "Groceries - Weekly Shopping",
      category: ExpenseCategory.GROCERIES,
      type: ExpenseType.SHARED,
      date: yesterday,
    },
  });

  const expense2 = await prisma.expense.create({
    data: {
      moduleId: moduleA.id,
      paidById: user2.id,
      amount: 80.0,
      title: "Internet Bill - December",
      category: ExpenseCategory.INTERNET,
      type: ExpenseType.SHARED,
      date: weekAgo,
    },
  });

  // Expense Splits (without percentage field)
  const splitAmount1 = expense1.amount / 3;
  const splitAmount2 = expense2.amount / 3;

  await prisma.expenseSplit.createMany({
    data: [
      {
        expenseId: expense1.id,
        userId: user1.id,
        amount: splitAmount1,
        isPaid: true,
      },
      {
        expenseId: expense1.id,
        userId: user2.id,
        amount: splitAmount1,
        isPaid: false,
      },
      {
        expenseId: expense1.id,
        userId: user3.id,
        amount: splitAmount1,
        isPaid: false,
      },
      {
        expenseId: expense2.id,
        userId: user1.id,
        amount: splitAmount2,
        isPaid: false,
      },
      {
        expenseId: expense2.id,
        userId: user2.id,
        amount: splitAmount2,
        isPaid: true,
      },
      {
        expenseId: expense2.id,
        userId: user3.id,
        amount: splitAmount2,
        isPaid: false,
      },
    ],
  });

  // Budgets (per user, has name/amount/period instead of moduleId/monthlyLimit/month/year)
  await prisma.budget.createMany({
    data: [
      {
        userId: user1.id,
        name: "Monthly Groceries",
        amount: 600.0,
        category: ExpenseCategory.GROCERIES,
        period: "monthly",
      },
      {
        userId: user1.id,
        name: "Monthly Entertainment",
        amount: 200.0,
        category: ExpenseCategory.ENTERTAINMENT,
        period: "monthly",
      },
    ],
  });

  // Settlements (has description not notes, isSettled not isPaid)
  await prisma.settlement.createMany({
    data: [
      {
        moduleId: moduleA.id,
        fromUserId: user3.id,
        toUserId: user1.id,
        amount: 50.0,
        description: "For groceries",
        isSettled: false,
      },
      {
        moduleId: moduleA.id,
        fromUserId: user2.id,
        toUserId: user3.id,
        amount: 35.0,
        description: "Internet share",
        isSettled: true,
        settledAt: yesterday,
      },
    ],
  });

  // ==================== INVOICES ====================
  console.log("📄 Creating invoices...");

  const invoice1 = await prisma.invoice.create({
    data: {
      moduleId: moduleA.id,
      createdById: user1.id,
      title: "December Expenses Share",
      description: "Your share of groceries and utilities for December",
      totalAmount: 87.5,
      status: InvoiceStatus.SENT,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  const invoice2 = await prisma.invoice.create({
    data: {
      moduleId: moduleA.id,
      createdById: user2.id,
      title: "Internet & Utilities",
      description: "Monthly bill share",
      totalAmount: 70.0,
      status: InvoiceStatus.PARTIALLY_PAID,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  // Invoice Items (has amount not unitPrice/totalPrice)
  await prisma.invoiceItem.createMany({
    data: [
      {
        invoiceId: invoice1.id,
        description: "Groceries share (25%)",
        amount: 37.5,
        quantity: 1,
      },
      {
        invoiceId: invoice1.id,
        description: "Utilities share (25%)",
        amount: 50.0,
        quantity: 1,
      },
      {
        invoiceId: invoice2.id,
        description: "Internet monthly share",
        amount: 20.0,
        quantity: 1,
      },
      {
        invoiceId: invoice2.id,
        description: "Utilities share",
        amount: 50.0,
        quantity: 1,
      },
    ],
  });

  // Invoice Payments (has userId not paidById)
  await prisma.invoicePayment.createMany({
    data: [
      {
        invoiceId: invoice2.id,
        userId: user3.id,
        amount: 30.0,
        notes: "First payment",
        paidAt: yesterday,
      },
    ],
  });

  // ==================== SERVICES (3.2) ====================
  console.log("🔧 Creating service providers and listings...");

  const provider1 = await prisma.serviceProvider.create({
    data: {
      userId: user1.id,
      bio: "Computer Science student offering tutoring in programming, algorithms, and data structures. 3 years of experience helping students ace their exams!",
      skills: [
        "Python",
        "Java",
        "C++",
        "Algorithms",
        "Data Structures",
        "Web Development",
      ],
      hourlyRate: 50.0,
      isAvailable: true,
      rating: 4.8,
      totalReviews: 12,
    },
  });

  const provider2 = await prisma.serviceProvider.create({
    data: {
      userId: user2.id,
      bio: "Architecture student with a passion for interior design. I can help with room decoration, furniture arrangement, and creating cozy spaces on a budget.",
      skills: [
        "Interior Design",
        "Space Planning",
        "DIY Decoration",
        "Color Coordination",
      ],
      hourlyRate: 40.0,
      isAvailable: true,
      rating: 4.9,
      totalReviews: 8,
    },
  });

  const provider3 = await prisma.serviceProvider.create({
    data: {
      userId: user3.id,
      bio: "Mechanical engineering student. I fix things! Computers, bikes, small appliances - if it's broken, I can probably repair it.",
      skills: [
        "Computer Repair",
        "Bicycle Repair",
        "Electronics",
        "Appliance Repair",
      ],
      hourlyRate: 35.0,
      isAvailable: true,
      rating: 4.6,
      totalReviews: 15,
    },
  });

  // Service Listings
  const service1 = await prisma.serviceListing.create({
    data: {
      title: "Programming Tutoring - Python & Java",
      description:
        "Struggling with programming assignments? I offer one-on-one tutoring sessions to help you understand concepts and complete your projects. Perfect for beginners and intermediate students.",
      category: ServiceCategory.TUTORING,
      price: 50.0,
      priceType: "per_hour",
      imageUrls: [],
      isActive: true,
      providerId: provider1.id,
      scope: PostScope.CAMPUS,
      campusId: campusA.id,
    },
  });

  const service2 = await prisma.serviceListing.create({
    data: {
      title: "Algorithm Exam Prep",
      description:
        "Intensive prep sessions for algorithms exams. Covers sorting, graphs, dynamic programming, and complexity analysis. Success guaranteed!",
      category: ServiceCategory.TUTORING,
      price: 60.0,
      priceType: "per_hour",
      imageUrls: [],
      isActive: true,
      providerId: provider1.id,
      scope: PostScope.CAMPUS,
      campusId: campusA.id,
    },
  });

  const service3 = await prisma.serviceListing.create({
    data: {
      title: "Room Makeover Service",
      description:
        "Transform your dorm room into a cozy living space! I'll help you plan the layout, choose colors, and suggest budget-friendly decoration ideas.",
      category: ServiceCategory.OTHER,
      price: 80.0,
      priceType: "flat_rate",
      imageUrls: [],
      isActive: true,
      providerId: provider2.id,
      scope: PostScope.DORM,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const service4 = await prisma.serviceListing.create({
    data: {
      title: "Laptop & PC Repair",
      description:
        "Computer running slow? Won't start? I diagnose and fix hardware and software issues. Free diagnostics - pay only if I fix it!",
      category: ServiceCategory.REPAIR,
      price: 30.0,
      priceType: "per_hour",
      imageUrls: [],
      isActive: true,
      providerId: provider3.id,
      scope: PostScope.DORM,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const service5 = await prisma.serviceListing.create({
    data: {
      title: "Bicycle Tune-Up & Repair",
      description:
        "Keep your bike running smoothly! I offer tune-ups, brake adjustments, tire changes, and basic repairs. Parts not included.",
      category: ServiceCategory.REPAIR,
      price: 25.0,
      priceType: "flat_rate",
      imageUrls: [],
      isActive: true,
      providerId: provider3.id,
      scope: PostScope.CAMPUS,
      campusId: campusA.id,
    },
  });

  // Service Bookings
  const booking1 = await prisma.serviceBooking.create({
    data: {
      serviceId: service1.id,
      providerId: provider1.id,
      clientId: user4.id,
      scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      duration: 60,
      notes: "Need help with Python OOP concepts",
      status: BookingStatus.CONFIRMED,
      price: 50.0,
    },
  });

  await prisma.serviceBooking.create({
    data: {
      serviceId: service4.id,
      providerId: provider3.id,
      clientId: user2.id,
      scheduledAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      duration: 90,
      notes: "Laptop overheating issue",
      status: BookingStatus.COMPLETED,
      price: 45.0,
    },
  });

  // Service Reviews
  await prisma.serviceReview.create({
    data: {
      bookingId: booking1.id,
      providerId: provider1.id,
      reviewerId: user4.id,
      rating: 5,
      comment: "Amazing tutor! Finally understood recursion. Highly recommend!",
    },
  });

  // ==================== FOOD SHARING (3.3) ====================
  console.log("🍕 Creating food sharing listings...");

  await prisma.foodListing.createMany({
    data: [
      {
        title: "Fresh Eggs (6 left)",
        description:
          "Bought a big pack but can't finish before going home for the weekend. Take them!",
        category: FoodCategory.DAIRY,
        quantity: "6 eggs",
        expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        imageUrls: [],
        location: "Room 303, Module A",
        status: FoodStatus.AVAILABLE,
        ownerId: user1.id,
        scope: PostScope.FLOOR,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Homemade Pierogi 🥟",
        description:
          "Made too many pierogi with my mom's recipe. Potato and cheese filling. Still warm!",
        category: FoodCategory.PREPARED_MEALS,
        quantity: "~15 pieces",
        expiresAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        imageUrls: [],
        location: "Kitchen, Floor 3",
        status: FoodStatus.AVAILABLE,
        ownerId: user2.id,
        scope: PostScope.MODULE,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Bread - half loaf",
        description:
          "Fresh bread from today, but I'm going away. Take it before it goes stale!",
        category: FoodCategory.BREAD,
        quantity: "Half loaf",
        expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        imageUrls: [],
        location: "Common room fridge",
        status: FoodStatus.RESERVED,
        ownerId: user3.id,
        reservedById: user4.id,
        scope: PostScope.FLOOR,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Apples and Oranges 🍎🍊",
        description:
          "Fruit basket from parents, way too much for me alone. Help yourself!",
        category: FoodCategory.FRUITS,
        quantity: "5 apples, 4 oranges",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        imageUrls: [],
        location: "Room 305",
        status: FoodStatus.AVAILABLE,
        ownerId: user4.id,
        scope: PostScope.MODULE,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Yogurt 4-pack",
        description: "Strawberry yogurt, expires soon. Grab it from my fridge!",
        category: FoodCategory.DAIRY,
        quantity: "4 cups",
        expiresAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        imageUrls: [],
        location: "Room 301",
        status: FoodStatus.TAKEN,
        ownerId: user1.id,
        scope: PostScope.FLOOR,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
      {
        title: "Leftover Pizza 🍕",
        description: "2 slices of pepperoni pizza from last night. Still good!",
        category: FoodCategory.PREPARED_MEALS,
        quantity: "2 slices",
        expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
        imageUrls: [],
        location: "Kitchen fridge, second shelf",
        status: FoodStatus.AVAILABLE,
        ownerId: user5.id,
        scope: PostScope.FLOOR,
        floorId: floorsT19[3].id,
        dormId: dormT19.id,
        campusId: campusA.id,
      },
    ],
  });

  // ==================== ISSUES (3.5) ====================
  console.log("🚨 Creating reported issues...");

  const issue1 = await prisma.issue.create({
    data: {
      title: "Hot water not working in shared bathroom",
      description:
        "The hot water in the shared bathroom on floor 3 has been out since yesterday morning. Cold showers are not fun!",
      category: IssueCategory.TECHNICAL,
      priority: IssuePriority.HIGH,
      status: IssueStatus.IN_PROGRESS,
      imageUrls: [],
      location: "Shared bathroom, Floor 3, T-19",
      isAnonymous: false,
      upvotes: 8,
      authorId: user1.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const issue2 = await prisma.issue.create({
    data: {
      title: "Broken window lock - security concern",
      description:
        "The lock on the common room window is broken. It won't close properly which is a security risk.",
      category: IssueCategory.SAFETY,
      priority: IssuePriority.URGENT,
      status: IssueStatus.OPEN,
      imageUrls: [],
      location: "Common room, Floor 3",
      isAnonymous: false,
      upvotes: 12,
      authorId: user2.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const issue3 = await prisma.issue.create({
    data: {
      title: "Kitchen sink constantly clogged",
      description:
        "The kitchen sink keeps getting clogged every few days. We've tried plunging but it keeps coming back. Might need professional help.",
      category: IssueCategory.TECHNICAL,
      priority: IssuePriority.MEDIUM,
      status: IssueStatus.OPEN,
      imageUrls: [],
      location: "Shared kitchen, Module A",
      isAnonymous: false,
      upvotes: 5,
      authorId: user3.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const issue4 = await prisma.issue.create({
    data: {
      title: "Loud music late at night",
      description:
        "Someone on our floor keeps playing loud music past midnight. It's affecting everyone's sleep and study time.",
      category: IssueCategory.NOISE,
      priority: IssuePriority.MEDIUM,
      status: IssueStatus.OPEN,
      imageUrls: [],
      location: "Floor 3, T-19",
      isAnonymous: true,
      upvotes: 7,
      authorId: user4.id,
      floorId: floorsT19[3].id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  await prisma.issue.create({
    data: {
      title: "Washing machine leaking",
      description:
        "The washing machine in the laundry room is leaking water. There's a small puddle forming underneath.",
      category: IssueCategory.FACILITIES,
      priority: IssuePriority.HIGH,
      status: IssueStatus.RESOLVED,
      imageUrls: [],
      location: "Laundry room, Ground floor",
      isAnonymous: false,
      upvotes: 3,
      authorId: user5.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  // Issue Votes
  await prisma.issueVote.createMany({
    data: [
      { issueId: issue1.id, userId: user2.id },
      { issueId: issue1.id, userId: user3.id },
      { issueId: issue1.id, userId: user4.id },
      { issueId: issue2.id, userId: user1.id },
      { issueId: issue2.id, userId: user3.id },
      { issueId: issue2.id, userId: user4.id },
      { issueId: issue2.id, userId: user5.id },
      { issueId: issue3.id, userId: user1.id },
      { issueId: issue3.id, userId: user2.id },
      { issueId: issue4.id, userId: user1.id },
      { issueId: issue4.id, userId: user2.id },
      { issueId: issue4.id, userId: user3.id },
    ],
  });

  // Issue Comments
  await prisma.issueComment.createMany({
    data: [
      {
        issueId: issue1.id,
        authorId: adminUser.id,
        content:
          "Maintenance has been notified. They should be there tomorrow morning.",
        isOfficial: true,
      },
      {
        issueId: issue1.id,
        authorId: user3.id,
        content: "Same issue on floor 2! Maybe it's building-wide?",
        isOfficial: false,
      },
      {
        issueId: issue2.id,
        authorId: user1.id,
        content:
          "I noticed this too. We should report it to the admin immediately.",
        isOfficial: false,
      },
      {
        issueId: issue2.id,
        authorId: adminUser.id,
        content:
          "Security team has been informed. Temporary fix applied, permanent repair scheduled for next week.",
        isOfficial: true,
      },
      {
        issueId: issue4.id,
        authorId: user2.id,
        content: "Maybe we should talk to them first before escalating?",
        isOfficial: false,
      },
    ],
  });

  // ==================== REVIEWS (3.6) ====================
  console.log("⭐ Creating location reviews and wishes...");

  // Location Reviews
  await prisma.locationReview.createMany({
    data: [
      {
        targetType: ReviewTargetType.DORM,
        targetId: dormT19.id,
        rating: 4,
        title: "Great location, decent facilities",
        content:
          "T-19 is in a perfect spot - close to campus and surrounded by shops. The rooms are a bit small but the community is amazing. Would recommend!",
        pros: ["Great location", "Friendly community", "Good internet"],
        cons: ["Small rooms", "Old furniture"],
        authorId: user1.id,
      },
      {
        targetType: ReviewTargetType.DORM,
        targetId: dormT19.id,
        rating: 5,
        title: "Best dorm experience!",
        content:
          "I've lived here for 2 years and loved every moment. The events, the people, the atmosphere - everything is great!",
        pros: ["Amazing community", "Regular events", "Helpful staff"],
        cons: [],
        authorId: user2.id,
      },
      {
        targetType: ReviewTargetType.DORM,
        targetId: dormT17.id,
        rating: 3,
        title: "Okay but could be better",
        content:
          "Decent place to live. Nothing special, nothing terrible. The kitchen could use some upgrades.",
        pros: ["Quiet", "Clean"],
        cons: ["Small kitchen", "Far from shops"],
        authorId: user3.id,
      },
      {
        targetType: ReviewTargetType.FLOOR,
        targetId: floorsT19[3].id,
        rating: 5,
        title: "Floor 3 is the best floor!",
        content:
          "We have the best neighbors! Everyone is so friendly and we often hang out together. The common room is always clean.",
        pros: ["Friendly neighbors", "Clean common areas", "Good views"],
        cons: [],
        authorId: user4.id,
      },
      {
        targetType: ReviewTargetType.MODULE,
        targetId: moduleA.id,
        rating: 4,
        title: "Good module, nice people",
        content:
          "Module A has a great vibe. We share chores fairly and there's rarely any drama. The shared kitchen is well-maintained.",
        pros: ["Fair chore rotation", "Good communication", "Clean kitchen"],
        cons: ["Bathroom could be bigger"],
        authorId: user1.id,
      },
    ],
  });

  // Location Wishes
  const wish1 = await prisma.locationWish.create({
    data: {
      targetType: ReviewTargetType.DORM,
      targetId: dormT19.id,
      title: "We need a gym!",
      description:
        "It would be amazing to have a small gym room in the basement. Even just some basic equipment like treadmills and weights would be great.",
      upvotes: 45,
      authorId: user3.id,
    },
  });

  const wish2 = await prisma.locationWish.create({
    data: {
      targetType: ReviewTargetType.DORM,
      targetId: dormT19.id,
      title: "24/7 Study Room",
      description:
        "A dedicated quiet study room that's open 24/7 would help a lot during exam season. The library closes too early!",
      upvotes: 38,
      authorId: user1.id,
    },
  });

  const wish3 = await prisma.locationWish.create({
    data: {
      targetType: ReviewTargetType.FLOOR,
      targetId: floorsT19[3].id,
      title: "Water cooler on our floor",
      description:
        "Having a water cooler would be convenient. Currently we have to go to ground floor for filtered water.",
      upvotes: 15,
      authorId: user2.id,
    },
  });

  await prisma.locationWish.create({
    data: {
      targetType: ReviewTargetType.MODULE,
      targetId: moduleA.id,
      title: "Microwave in the kitchen",
      description:
        "Our module kitchen doesn't have a microwave. It would make reheating food so much easier!",
      upvotes: 8,
      authorId: user4.id,
    },
  });

  // Wish Votes
  await prisma.wishVote.createMany({
    data: [
      { wishId: wish1.id, userId: user1.id },
      { wishId: wish1.id, userId: user2.id },
      { wishId: wish1.id, userId: user4.id },
      { wishId: wish2.id, userId: user2.id },
      { wishId: wish2.id, userId: user3.id },
      { wishId: wish3.id, userId: user1.id },
      { wishId: wish3.id, userId: user4.id },
    ],
  });

  // ==================== GROUPS (3.7) ====================
  console.log("👥 Creating community groups...");

  const group1 = await prisma.communityGroup.create({
    data: {
      name: "T-19 Gaming Club",
      description:
        "For all gamers in T-19! We organize tournaments, game nights, and casual gaming sessions. All skill levels welcome!",
      category: GroupCategory.GAMING,
      imageUrl: null,
      isPrivate: false,
      scope: PostScope.DORM,
      creatorId: user3.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const group2 = await prisma.communityGroup.create({
    data: {
      name: "Floor 3 Fitness Buddies",
      description:
        "Looking for workout partners? Join us! We do morning runs, gym sessions, and home workouts together.",
      category: GroupCategory.SPORTS,
      imageUrl: null,
      isPrivate: false,
      scope: PostScope.FLOOR,
      creatorId: user2.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  const group3 = await prisma.communityGroup.create({
    data: {
      name: "CS Study Group",
      description:
        "Computer Science students unite! Share notes, discuss assignments, prepare for exams together.",
      category: GroupCategory.STUDY,
      imageUrl: null,
      isPrivate: false,
      scope: PostScope.CAMPUS,
      creatorId: user1.id,
      campusId: campusA.id,
    },
  });

  const group4 = await prisma.communityGroup.create({
    data: {
      name: "Module A Residents",
      description:
        "Private group for Module A residents. Discuss module matters, share updates, coordinate chores.",
      category: GroupCategory.SOCIAL,
      imageUrl: null,
      isPrivate: true,
      scope: PostScope.MODULE,
      creatorId: user1.id,
      campusId: campusA.id,
      dormId: dormT19.id,
    },
  });

  const group5 = await prisma.communityGroup.create({
    data: {
      name: "Board Game Enthusiasts",
      description:
        "Love board games? So do we! Regular game nights every Friday. Bring your favorite games!",
      category: GroupCategory.HOBBY,
      imageUrl: null,
      isPrivate: false,
      scope: PostScope.DORM,
      creatorId: user2.id,
      dormId: dormT19.id,
      campusId: campusA.id,
    },
  });

  // Group Members
  await prisma.groupMember.createMany({
    data: [
      // Gaming Club
      { groupId: group1.id, userId: user3.id, role: GroupRole.ADMIN },
      { groupId: group1.id, userId: user1.id, role: GroupRole.MEMBER },
      { groupId: group1.id, userId: user5.id, role: GroupRole.MEMBER },
      // Fitness Buddies
      { groupId: group2.id, userId: user2.id, role: GroupRole.ADMIN },
      { groupId: group2.id, userId: user1.id, role: GroupRole.MEMBER },
      { groupId: group2.id, userId: user4.id, role: GroupRole.MEMBER },
      // CS Study Group
      { groupId: group3.id, userId: user1.id, role: GroupRole.ADMIN },
      { groupId: group3.id, userId: user3.id, role: GroupRole.MODERATOR },
      { groupId: group3.id, userId: user4.id, role: GroupRole.MEMBER },
      // Module A Residents
      { groupId: group4.id, userId: user1.id, role: GroupRole.ADMIN },
      { groupId: group4.id, userId: user2.id, role: GroupRole.MEMBER },
      { groupId: group4.id, userId: user3.id, role: GroupRole.MEMBER },
      { groupId: group4.id, userId: user4.id, role: GroupRole.MEMBER },
      // Board Game Enthusiasts
      { groupId: group5.id, userId: user2.id, role: GroupRole.ADMIN },
      { groupId: group5.id, userId: user3.id, role: GroupRole.MEMBER },
    ],
  });

  // Group Messages
  await prisma.groupMessage.createMany({
    data: [
      {
        groupId: group1.id,
        authorId: user3.id,
        content:
          "Welcome to the Gaming Club! Who's up for some FIFA tonight? 🎮",
      },
      {
        groupId: group1.id,
        authorId: user1.id,
        content: "Count me in! What time?",
      },
      {
        groupId: group1.id,
        authorId: user3.id,
        content: "8 PM in the common room. Bring snacks!",
      },
      {
        groupId: group2.id,
        authorId: user2.id,
        content:
          "Morning run tomorrow at 6:30 AM! Meet at the main entrance 🏃‍♀️",
      },
      {
        groupId: group2.id,
        authorId: user4.id,
        content: "I'll be there! Should I bring water bottles?",
      },
      {
        groupId: group3.id,
        authorId: user1.id,
        content:
          "Exam prep session this Saturday at 2 PM. We'll cover algorithms chapter 5-7.",
      },
      {
        groupId: group3.id,
        authorId: user4.id,
        content: "Perfect timing! I really need help with graph algorithms.",
      },
      {
        groupId: group4.id,
        authorId: user1.id,
        content:
          "Hey everyone! Just a reminder - it's Piotr's turn to clean the kitchen this week.",
      },
      {
        groupId: group4.id,
        authorId: user3.id,
        content: "On it! Will clean it this evening 🧹",
      },
    ],
  });

  // Group Events
  const groupEvent1 = await prisma.groupEvent.create({
    data: {
      groupId: group1.id,
      title: "FIFA Tournament 🏆",
      description:
        "Monthly FIFA tournament! Single elimination, winner gets bragging rights. Sign up by commenting!",
      location: "Common Room, T-19",
      startTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      endTime: new Date(
        Date.now() + 5 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000,
      ),
      creatorId: user3.id,
    },
  });

  const groupEvent2 = await prisma.groupEvent.create({
    data: {
      groupId: group2.id,
      title: "Weekend Hiking Trip 🥾",
      description:
        "Let's explore the trails near Wrocław! Moderate difficulty, about 10km. Bring lunch and water.",
      location: "Meet at T-19 entrance",
      startTime: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
      endTime: new Date(
        Date.now() + 9 * 24 * 60 * 60 * 1000 + 6 * 60 * 60 * 1000,
      ),
      creatorId: user2.id,
    },
  });

  const groupEvent3 = await prisma.groupEvent.create({
    data: {
      groupId: group5.id,
      title: "Board Game Night - Catan Special",
      description:
        "This Friday is Catan night! Beginners welcome, we'll teach you the rules. Snacks provided!",
      location: "Common Room, Floor 3",
      startTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      endTime: new Date(
        Date.now() + 3 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000,
      ),
      creatorId: user2.id,
    },
  });

  // Group Event Attendees
  await prisma.groupEventAttendee.createMany({
    data: [
      {
        eventId: groupEvent1.id,
        userId: user3.id,
        status: AttendeeStatus.GOING,
      },
      {
        eventId: groupEvent1.id,
        userId: user1.id,
        status: AttendeeStatus.GOING,
      },
      {
        eventId: groupEvent1.id,
        userId: user5.id,
        status: AttendeeStatus.INTERESTED,
      },
      {
        eventId: groupEvent2.id,
        userId: user2.id,
        status: AttendeeStatus.GOING,
      },
      {
        eventId: groupEvent2.id,
        userId: user1.id,
        status: AttendeeStatus.GOING,
      },
      {
        eventId: groupEvent2.id,
        userId: user4.id,
        status: AttendeeStatus.GOING,
      },
      {
        eventId: groupEvent3.id,
        userId: user2.id,
        status: AttendeeStatus.GOING,
      },
      {
        eventId: groupEvent3.id,
        userId: user3.id,
        status: AttendeeStatus.GOING,
      },
      {
        eventId: groupEvent3.id,
        userId: user1.id,
        status: AttendeeStatus.INTERESTED,
      },
    ],
  });

  // ==================== LOCAL ALERTS (3.9) ====================
  console.log("⚠️ Creating local alerts...");

  const alert1 = await prisma.localAlert.create({
    data: {
      type: AlertType.SAFETY,
      title: "Suspicious person near dorm entrance",
      description:
        "Saw someone unfamiliar trying to follow students into the building around 10 PM. Be careful and don't let strangers in!",
      location: "T-19 Main Entrance",
      latitude: 51.1085,
      longitude: 17.0392,
      expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      status: AlertStatus.VERIFIED,
      authorId: user1.id,
    },
  });

  const alert2 = await prisma.localAlert.create({
    data: {
      type: AlertType.SERVICE,
      title: "Elevator maintenance scheduled",
      description:
        "Main elevator will be out of service tomorrow from 9 AM to 3 PM for routine maintenance.",
      location: "T-19 Main Elevator",
      expiresAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      status: AlertStatus.VERIFIED,
      authorId: adminUser.id,
    },
  });

  const alert3 = await prisma.localAlert.create({
    data: {
      type: AlertType.WEATHER,
      title: "Heavy rain warning ⛈️",
      description:
        "Weather service predicts heavy rain and strong winds tonight. Secure your balcony items and avoid going out if possible.",
      location: "Wrocław area",
      expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
      status: AlertStatus.VERIFIED,
      authorId: user2.id,
    },
  });

  await prisma.localAlert.create({
    data: {
      type: AlertType.EVENT,
      title: "Fire drill tomorrow at 11 AM",
      description:
        "Mandatory fire drill for all T-19 residents. Please evacuate when you hear the alarm and gather at the designated meeting point.",
      location: "T-19",
      expiresAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      status: AlertStatus.VERIFIED,
      authorId: adminUser.id,
    },
  });

  await prisma.localAlert.create({
    data: {
      type: AlertType.LOST_FOUND,
      title: "Found: Student ID Card",
      description:
        "Found a student ID card near the bike rack. Name starts with 'M'. Come to Room 303 to claim it.",
      location: "Bike rack, T-19",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: AlertStatus.UNVERIFIED,
      authorId: user3.id,
    },
  });

  await prisma.localAlert.create({
    data: {
      type: AlertType.NOISE,
      title: "Construction noise warning",
      description:
        "Road construction starting next week on the street behind T-19. Expect noise from 7 AM to 5 PM on weekdays.",
      location: "Behind T-19",
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: AlertStatus.VERIFIED,
      authorId: adminUser.id,
    },
  });

  // Alert Verifications
  await prisma.alertVerification.createMany({
    data: [
      { alertId: alert1.id, userId: user2.id, isValid: true },
      { alertId: alert1.id, userId: user3.id, isValid: true },
      { alertId: alert1.id, userId: user4.id, isValid: true },
      { alertId: alert2.id, userId: user1.id, isValid: true },
      { alertId: alert2.id, userId: user3.id, isValid: true },
      { alertId: alert3.id, userId: user1.id, isValid: true },
      { alertId: alert3.id, userId: user4.id, isValid: true },
    ],
  });

  // ==================== MORE NOTIFICATIONS ====================
  console.log("🔔 Creating more notifications...");

  await prisma.notification.createMany({
    data: [
      // Food sharing notifications
      {
        type: NotificationType.SYSTEM,
        title: "Food Available!",
        message: "Someone is sharing 'Fresh Eggs' near you. Check it out!",
        userId: user2.id,
        isRead: false,
      },
      {
        type: NotificationType.SYSTEM,
        title: "Food Reserved",
        message:
          "Maria reserved your 'Bread - half loaf'. Contact her for pickup.",
        userId: user3.id,
        isRead: true,
      },
      // Issue notifications
      {
        type: NotificationType.SYSTEM,
        title: "Issue Update",
        message: "The hot water issue has been assigned to maintenance.",
        userId: user1.id,
        isRead: false,
      },
      {
        type: NotificationType.NEW_COMMENT,
        title: "New Comment",
        message: "Admin commented on your reported issue.",
        userId: user1.id,
        isRead: false,
      },
      // Group notifications
      {
        type: NotificationType.SYSTEM,
        title: "New Group Event",
        message: "FIFA Tournament scheduled in T-19 Gaming Club. RSVP now!",
        userId: user1.id,
        isRead: false,
      },
      {
        type: NotificationType.NEW_MESSAGE,
        title: "New Group Message",
        message: "New message in 'CS Study Group'",
        userId: user4.id,
        isRead: false,
      },
      // Alert notifications
      {
        type: NotificationType.ANNOUNCEMENT,
        title: "Safety Alert",
        message: "New safety alert near your location. Stay vigilant!",
        userId: user2.id,
        isRead: false,
      },
      {
        type: NotificationType.ANNOUNCEMENT,
        title: "Fire Drill Tomorrow",
        message: "Mandatory fire drill at 11 AM. Please be prepared.",
        userId: user1.id,
        isRead: false,
      },
      {
        type: NotificationType.ANNOUNCEMENT,
        title: "Fire Drill Tomorrow",
        message: "Mandatory fire drill at 11 AM. Please be prepared.",
        userId: user2.id,
        isRead: false,
      },
      {
        type: NotificationType.ANNOUNCEMENT,
        title: "Fire Drill Tomorrow",
        message: "Mandatory fire drill at 11 AM. Please be prepared.",
        userId: user3.id,
        isRead: false,
      },
      // Service notifications
      {
        type: NotificationType.SYSTEM,
        title: "Booking Confirmed",
        message:
          "Your tutoring session with Jan has been confirmed for Saturday.",
        userId: user4.id,
        isRead: true,
      },
      {
        type: NotificationType.SYSTEM,
        title: "New Booking Request",
        message: "Maria wants to book your Programming Tutoring service.",
        userId: user1.id,
        isRead: false,
      },
    ],
  });

  // ==================== MORE MODULES ====================
  console.log("📦 Creating additional modules...");

  // Add more modules for T-19 floor 3
  const moduleC_T19 = await prisma.module.create({
    data: {
      name: "C",
      description: "Module C - North wing",
      floorId: floorsT19[3].id,
    },
  });

  // Add modules for other floors
  await prisma.module.createMany({
    data: [
      { name: "A", floorId: floorsT19[4].id },
      { name: "B", floorId: floorsT19[4].id },
      { name: "A", floorId: floorsT19[5].id },
      { name: "B", floorId: floorsT19[5].id },
      { name: "A", floorId: floorsT17[3].id },
      { name: "B", floorId: floorsT17[3].id },
      { name: "A", floorId: floorsT3[2].id },
      { name: "B", floorId: floorsT3[2].id },
    ],
  });

  // Create rooms for new module
  for (let i = 21; i <= 25; i++) {
    await prisma.room.create({
      data: {
        number: `3${i}`,
        capacity: 2,
        moduleId: moduleC_T19.id,
      },
    });
  }

  console.log("✅ Seed completed successfully!");
  console.log("\n🔐 Test accounts:");
  console.log("   Admin: admin@modulownik.pl / password123");
  console.log("   User:  jan.kowalski@student.pwr.edu.pl / password123");
}

main()
  .catch((error: unknown) => {
    console.error("❌ Error seeding database:", error);
    throw error;
  })
  .finally(() => {
    prisma.$disconnect();
  });
