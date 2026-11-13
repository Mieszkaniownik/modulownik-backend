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
@UseGuards(AuthGuard)
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  // ==================== INVOICES ====================

  @Post()
  createInvoice(
    @Body() dto: CreateInvoiceDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.createInvoice(dto, user.userId);
  }

  @Get()
  getInvoices(@Query() query: InvoiceQueryDto) {
    return this.invoiceService.getInvoices(query);
  }

  @Get(":id")
  getInvoiceById(@Param("id") id: string) {
    return this.invoiceService.getInvoiceById(id);
  }

  @Patch(":id")
  updateInvoice(
    @Param("id") id: string,
    @Body() dto: UpdateInvoiceDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.updateInvoice(id, dto, user.userId);
  }

  @Post(":id/send")
  sendInvoice(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.sendInvoice(id, user.userId);
  }

  @Post(":id/cancel")
  cancelInvoice(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.cancelInvoice(id, user.userId);
  }

  @Delete(":id")
  deleteInvoice(
    @Param("id") id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.deleteInvoice(id, user.userId);
  }

  // ==================== INVOICE ITEMS ====================

  @Post(":id/items")
  addInvoiceItem(
    @Param("id") invoiceId: string,
    @Body() dto: CreateInvoiceItemDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.addInvoiceItem(invoiceId, dto, user.userId);
  }

  @Patch("items/:itemId")
  updateInvoiceItem(
    @Param("itemId") itemId: string,
    @Body() dto: UpdateInvoiceItemDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.updateInvoiceItem(itemId, dto, user.userId);
  }

  @Delete("items/:itemId")
  deleteInvoiceItem(
    @Param("itemId") itemId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.deleteInvoiceItem(itemId, user.userId);
  }

  // ==================== PAYMENTS ====================

  @Post("payments")
  recordPayment(
    @Body() dto: CreateInvoicePaymentDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.recordPayment(dto, user.userId);
  }

  @Get(":id/payments")
  getPayments(@Param("id") invoiceId: string) {
    return this.invoiceService.getPayments(invoiceId);
  }

  // ==================== GENERATE FROM EXPENSES ====================

  @Post("generate-from-expenses")
  generateFromExpenses(
    @Body() dto: GenerateInvoiceFromExpensesDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.invoiceService.generateFromExpenses(dto, user.userId);
  }

  // ==================== STATS ====================

  @Get("stats/:moduleId")
  getInvoiceStats(@Param("moduleId") moduleId: string) {
    return this.invoiceService.getInvoiceStats(moduleId);
  }

  @Get("summary/user")
  getUserInvoiceSummary(@CurrentUser() user: { userId: string }) {
    return this.invoiceService.getUserInvoiceSummary(user.userId);
  }
}
