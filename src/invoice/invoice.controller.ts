import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/decorators";
import { ModuleMembershipGuard } from "../membership/module-membership.guard";
import {
  CreateInvoiceDto,
  CreateInvoiceItemDto,
  CreateInvoicePaymentDto,
  GenerateInvoiceFromExpensesDto,
  InvoiceQueryDto,
  UpdateInvoiceDto,
  UpdateInvoiceItemDto,
} from "./dto";
import { InvoiceService } from "./invoice.service";

@Controller("invoices")
@UseGuards(AuthGuard, ModuleMembershipGuard)
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Post()
  async createInvoice(
    @Body() dto: CreateInvoiceDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.createInvoice(dto, user.userId);
  }

  @Get()
  async getInvoices(
    @Query() query: InvoiceQueryDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.getInvoices(query, user.userId);
  }

  @Get(":id")
  async getInvoiceById(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.getInvoiceById(id, user.userId);
  }

  @Patch(":id")
  async updateInvoice(
    @Param("id") id: string,
    @Body() dto: UpdateInvoiceDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.updateInvoice(id, dto, user.userId);
  }

  @Post(":id/send")
  async sendInvoice(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.sendInvoice(id, user.userId);
  }

  @Post(":id/cancel")
  async cancelInvoice(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.cancelInvoice(id, user.userId);
  }

  @Delete(":id")
  async deleteInvoice(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.deleteInvoice(id, user.userId);
  }

  @Post(":id/items")
  async addInvoiceItem(
    @Param("id") invoiceId: string,
    @Body() dto: CreateInvoiceItemDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.addInvoiceItem(invoiceId, dto, user.userId);
  }

  @Patch("items/:itemId")
  async updateInvoiceItem(
    @Param("itemId") itemId: string,
    @Body() dto: UpdateInvoiceItemDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.updateInvoiceItem(itemId, dto, user.userId);
  }

  @Delete("items/:itemId")
  async deleteInvoiceItem(
    @Param("itemId") itemId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.deleteInvoiceItem(itemId, user.userId);
  }

  @Post("payments")
  async recordPayment(
    @Body() dto: CreateInvoicePaymentDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.recordPayment(dto, user.userId);
  }

  @Get(":id/payments")
  getPayments(
    @Param("id") invoiceId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.getPayments(invoiceId, user.userId);
  }

  @Post("generate-from-expenses")
  async generateFromExpenses(
    @Body() dto: GenerateInvoiceFromExpensesDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.generateFromExpenses(dto, user.userId);
  }

  @Get("stats/:moduleId")
  async getInvoiceStats(@Param("moduleId") moduleId: string) {
    return this.invoiceService.getInvoiceStats(moduleId);
  }

  @Get("summary/user")
  async getUserInvoiceSummary(@CurrentUser() user: { userId: string }) {
    return this.invoiceService.getUserInvoiceSummary(user.userId);
  }
}
