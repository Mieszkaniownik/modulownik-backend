import { InvoiceStatus, Prisma } from "@prisma/client";

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { DatabaseService } from "../database/database.service";
import { MembershipService } from "../membership/membership.service";
import {
  CreateInvoiceDto,
  CreateInvoiceItemDto,
  CreateInvoicePaymentDto,
  GenerateInvoiceFromExpensesDto,
  InvoiceQueryDto,
  UpdateInvoiceDto,
  UpdateInvoiceItemDto,
} from "./dto";

const userSelect = {
  id: true,
  firstName: true,
  lastName: true,
  nickname: true,
  avatarUrl: true,
  email: true,
};

@Injectable()
export class InvoiceService {
  constructor(
    private readonly db: DatabaseService,
    private readonly membership: MembershipService,
  ) {}

  async createInvoice(dto: CreateInvoiceDto, userId: string) {
    const { items, ...invoiceData } = dto;

    const totalAmount = items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );

    const invoice = await this.db.invoice.create({
      data: {
        moduleId: invoiceData.moduleId,
        createdById: userId,
        title: invoiceData.title ?? `Invoice`,
        description: invoiceData.description,
        totalAmount,
        dueDate:
          invoiceData.dueDate ??
          new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        status: InvoiceStatus.DRAFT,
        items: {
          create: items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            amount: item.unitPrice * item.quantity,
          })),
        },
      },
      include: {
        createdBy: { select: userSelect },
        module: true,
        items: true,
        payments: true,
      },
    });

    return invoice;
  }

  async getInvoices(query: InvoiceQueryDto, userId?: string) {
    const where: Prisma.InvoiceWhereInput = {};

    if (query.moduleId) {
      where.moduleId = query.moduleId;
    }
    if (query.fromUserId) {
      where.createdById = query.fromUserId;
    }
    if (query.status) {
      where.status = query.status;
    }

    if (!query.moduleId && userId && !(await this.membership.isAdmin(userId))) {
      const userModuleId = await this.membership.getUserModuleId(userId);
      if (!userModuleId) {
        return [];
      }
      where.moduleId = userModuleId;
    } else if (query.moduleId && userId) {
      await this.membership.assertModuleMember(userId, query.moduleId);
    }

    return this.db.invoice.findMany({
      where,
      include: {
        createdBy: { select: userSelect },
        module: true,
        items: true,
        _count: {
          select: { payments: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getInvoiceById(id: string, userId?: string) {
    const invoice = await this.db.invoice.findUnique({
      where: { id },
      include: {
        createdBy: { select: userSelect },
        module: true,
        items: true,
        payments: {
          include: {
            user: { select: userSelect },
          },
          orderBy: { paidAt: "desc" },
        },
      },
    });

    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }

    if (userId) {
      await this.membership.assertModuleMember(userId, invoice.moduleId);
    }

    const paidAmount = invoice.payments.reduce((sum, p) => sum + p.amount, 0);

    return {
      ...invoice,
      paidAmount,
      remainingAmount: invoice.totalAmount - paidAmount,
    };
  }

  async updateInvoice(id: string, dto: UpdateInvoiceDto, userId: string) {
    const invoice = await this.db.invoice.findUnique({ where: { id } });

    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }

    if (invoice.createdById !== userId) {
      throw new ForbiddenException(
        "Only the invoice creator can edit this invoice",
      );
    }

    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException("Only draft invoices can be edited");
    }

    const updateData: Prisma.InvoiceUncheckedUpdateInput = {};
    if (dto.title !== undefined) {
      updateData.title = dto.title;
    }
    if (dto.description !== undefined) {
      updateData.description = dto.description;
    }
    if (dto.dueDate !== undefined) {
      updateData.dueDate = dto.dueDate;
    }
    if (dto.status !== undefined) {
      updateData.status = dto.status;
    }

    return this.db.invoice.update({
      where: { id },
      data: updateData,
      include: {
        createdBy: { select: userSelect },
        module: true,
        items: true,
      },
    });
  }

  async sendInvoice(id: string, userId: string) {
    const invoice = await this.db.invoice.findUnique({ where: { id } });

    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }

    if (invoice.createdById !== userId) {
      throw new ForbiddenException(
        "Only the invoice creator can send this invoice",
      );
    }

    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException("Only draft invoices can be sent");
    }

    return this.db.invoice.update({
      where: { id },
      data: { status: InvoiceStatus.SENT },
      include: {
        createdBy: { select: userSelect },
        module: true,
        items: true,
      },
    });
  }

  async cancelInvoice(id: string, userId: string) {
    const invoice = await this.db.invoice.findUnique({ where: { id } });

    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }

    if (invoice.createdById !== userId) {
      throw new ForbiddenException(
        "Only the invoice creator can cancel this invoice",
      );
    }

    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException("Cannot cancel a paid invoice");
    }

    return this.db.invoice.update({
      where: { id },
      data: { status: InvoiceStatus.CANCELLED },
    });
  }

  async deleteInvoice(id: string, userId: string) {
    const invoice = await this.db.invoice.findUnique({ where: { id } });

    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }

    if (invoice.createdById !== userId) {
      throw new ForbiddenException(
        "Only the invoice creator can delete this invoice",
      );
    }

    if (
      invoice.status !== InvoiceStatus.DRAFT &&
      invoice.status !== InvoiceStatus.CANCELLED
    ) {
      throw new BadRequestException(
        "Only draft or cancelled invoices can be deleted",
      );
    }

    await this.db.invoice.delete({ where: { id } });
    return { message: "Invoice deleted successfully" };
  }

  async addInvoiceItem(
    invoiceId: string,
    dto: CreateInvoiceItemDto,
    userId: string,
  ) {
    const invoice = await this.db.invoice.findUnique({
      where: { id: invoiceId },
    });

    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }

    if (invoice.createdById !== userId) {
      throw new ForbiddenException("Only the invoice creator can add items");
    }

    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException("Only draft invoices can be modified");
    }

    const item = await this.db.invoiceItem.create({
      data: {
        invoiceId,
        description: dto.description,
        quantity: dto.quantity,
        amount: dto.unitPrice * dto.quantity,
      },
    });

    await this.updateInvoiceTotal(invoiceId);

    return item;
  }

  async updateInvoiceItem(
    itemId: string,
    dto: UpdateInvoiceItemDto,
    userId: string,
  ) {
    const item = await this.db.invoiceItem.findUnique({
      where: { id: itemId },
      include: { invoice: true },
    });

    if (!item) {
      throw new NotFoundException("Invoice item not found");
    }

    if (item.invoice.createdById !== userId) {
      throw new ForbiddenException("Only the invoice creator can modify items");
    }

    if (item.invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException("Only draft invoices can be modified");
    }

    const quantity = dto.quantity ?? item.quantity;
    const unitPrice = dto.unitPrice ?? item.amount / item.quantity;

    const updatedItem = await this.db.invoiceItem.update({
      where: { id: itemId },
      data: {
        description: dto.description,
        quantity,
        amount: quantity * unitPrice,
      },
    });

    await this.updateInvoiceTotal(item.invoiceId);

    return updatedItem;
  }

  async deleteInvoiceItem(itemId: string, userId: string) {
    const item = await this.db.invoiceItem.findUnique({
      where: { id: itemId },
      include: { invoice: true },
    });

    if (!item) {
      throw new NotFoundException("Invoice item not found");
    }

    if (item.invoice.createdById !== userId) {
      throw new ForbiddenException("Only the invoice creator can delete items");
    }

    if (item.invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException("Only draft invoices can be modified");
    }

    await this.db.invoiceItem.delete({ where: { id: itemId } });

    await this.updateInvoiceTotal(item.invoiceId);

    return { message: "Invoice item deleted successfully" };
  }

  async recordPayment(dto: CreateInvoicePaymentDto, userId: string) {
    const invoice = await this.db.invoice.findUnique({
      where: { id: dto.invoiceId },
      include: { payments: true },
    });

    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }

    await this.membership.assertModuleMember(userId, invoice.moduleId);

    if (invoice.status === InvoiceStatus.CANCELLED) {
      throw new BadRequestException("Cannot pay a cancelled invoice");
    }

    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException("Invoice is already paid");
    }

    const paidAmount = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
    const remainingAmount = invoice.totalAmount - paidAmount;

    if (dto.amount > remainingAmount) {
      throw new BadRequestException(
        `Payment amount exceeds remaining balance (${remainingAmount})`,
      );
    }

    const payment = await this.db.invoicePayment.create({
      data: {
        invoiceId: dto.invoiceId,
        userId,
        amount: dto.amount,
        notes: dto.notes,
      },
      include: {
        user: { select: userSelect },
      },
    });

    const newPaidAmount = paidAmount + dto.amount;
    let newStatus: InvoiceStatus = invoice.status;

    if (newPaidAmount >= invoice.totalAmount) {
      newStatus = InvoiceStatus.PAID;
    } else if (newPaidAmount > 0) {
      newStatus = InvoiceStatus.PARTIALLY_PAID;
    }

    if (newStatus !== invoice.status) {
      await this.db.invoice.update({
        where: { id: dto.invoiceId },
        data: { status: newStatus },
      });
    }

    return payment;
  }

  async getPayments(invoiceId: string, userId?: string) {
    if (userId) {
      const invoice = await this.db.invoice.findUnique({
        where: { id: invoiceId },
      });
      if (!invoice) {
        throw new NotFoundException("Invoice not found");
      }
      await this.membership.assertModuleMember(userId, invoice.moduleId);
    }

    return this.db.invoicePayment.findMany({
      where: { invoiceId },
      include: {
        user: { select: userSelect },
      },
      orderBy: { paidAt: "desc" },
    });
  }

  async generateFromExpenses(
    dto: GenerateInvoiceFromExpensesDto,
    userId: string,
  ) {
    const { moduleId, toUserId, startDate, endDate, dueDate } = dto;

    const splits = await this.db.expenseSplit.findMany({
      where: {
        userId: toUserId,
        isPaid: false,
        expense: {
          moduleId,
          paidById: userId,
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
      },
      include: {
        expense: {
          include: {
            paidBy: { select: userSelect },
          },
        },
      },
    });

    if (splits.length === 0) {
      throw new BadRequestException("No unpaid expenses found for this user");
    }

    const items: CreateInvoiceItemDto[] = splits.map((split) => ({
      description: `${split.expense.description} (${split.expense.date.toLocaleDateString()})`,
      quantity: 1,
      unitPrice: split.amount,
    }));

    const invoice = await this.createInvoice(
      {
        moduleId,
        toUserId,
        title: `Expense Settlement - ${new Date().toLocaleDateString()}`,
        description: `Invoice for shared expenses from ${startDate?.toLocaleDateString() ?? "beginning"} to ${endDate?.toLocaleDateString() ?? "now"}`,
        dueDate,
        items,
      },
      userId,
    );

    return invoice;
  }

  private async updateInvoiceTotal(invoiceId: string) {
    const items = await this.db.invoiceItem.findMany({
      where: { invoiceId },
    });

    const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);

    await this.db.invoice.update({
      where: { id: invoiceId },
      data: { totalAmount },
    });
  }

  async getInvoiceStats(moduleId: string) {
    const invoices = await this.db.invoice.findMany({
      where: { moduleId },
      include: { payments: true },
    });

    const totalInvoices = invoices.length;
    const totalAmount = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

    const paidAmount = invoices
      .filter((inv) => inv.status === InvoiceStatus.PAID)
      .reduce((sum, inv) => sum + inv.totalAmount, 0);

    const pendingAmount = invoices
      .filter(
        (inv) =>
          inv.status !== InvoiceStatus.PAID &&
          inv.status !== InvoiceStatus.CANCELLED,
      )
      .reduce((sum, inv) => {
        const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
        return sum + inv.totalAmount - paid;
      }, 0);

    const overdueInvoices = invoices.filter(
      (inv) =>
        inv.status !== InvoiceStatus.PAID &&
        inv.status !== InvoiceStatus.CANCELLED &&
        inv.dueDate < new Date(),
    ).length;

    const byStatus = Object.values(InvoiceStatus).map((status) => ({
      status,
      count: invoices.filter((inv) => inv.status === status).length,
    }));

    return {
      totalInvoices,
      totalAmount,
      paidAmount,
      pendingAmount,
      overdueInvoices,
      byStatus,
    };
  }

  async getUserInvoiceSummary(userId: string) {
    const created = await this.db.invoice.findMany({
      where: { createdById: userId },
      include: { payments: true },
    });

    const createdTotal = created.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const createdPaid = created
      .filter((inv) => inv.status === InvoiceStatus.PAID)
      .reduce((sum, inv) => sum + inv.totalAmount, 0);

    const paymentsMade = await this.db.invoicePayment.findMany({
      where: { userId },
    });
    const totalPaid = paymentsMade.reduce((sum, p) => sum + p.amount, 0);

    return {
      created: {
        count: created.length,
        total: createdTotal,
        paid: createdPaid,
        pending: createdTotal - createdPaid,
      },
      payments: {
        count: paymentsMade.length,
        total: totalPaid,
      },
    };
  }
}
