import { Transporter, createTransport } from "nodemailer";

import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(private readonly configService: ConfigService) {
    this.transporter = createTransport({
      host: this.configService.get<string>("SMTP_HOST") ?? "localhost",
      port: Number(this.configService.get<string>("SMTP_PORT") ?? "1025"),
      secure: false,
      auth:
        this.configService.get<string>("SMTP_USER") === undefined
          ? undefined
          : {
              user: this.configService.get<string>("SMTP_USER") ?? "",
              pass: this.configService.get<string>("SMTP_PASS") ?? "",
            },
    });
    this.from =
      this.configService.get<string>("MAIL_FROM") ??
      "Modułownik <no-reply@modulownik.local>";
  }

  async sendMail(to: string, subject: string, html: string): Promise<void> {
    try {
      await this.transporter.sendMail({ from: this.from, to, subject, html });
    } catch (error) {
      this.logger.error(`Failed to send email to ${to}: ${String(error)}`);
    }
  }

  async sendVerificationEmail(to: string, link: string): Promise<void> {
    return this.sendMail(
      to,
      "Potwierdź swój adres e-mail w Modułowniku",
      `<p>Cześć!</p><p>Potwierdź swój adres e-mail klikając w poniższy link:</p><p><a href="${link}">${link}</a></p><p>Link jest ważny 24 godziny.</p>`,
    );
  }

  async sendAccountExistsEmail(to: string, link: string): Promise<void> {
    return this.sendMail(
      to,
      "Masz już konto w Modułowniku",
      `<p>Cześć!</p><p>Ktoś próbował założyć konto na ten adres e-mail, ale konto już istnieje. Jeśli to Ty, zaloguj się lub zresetuj hasło: <a href="${link}">${link}</a></p><p>Jeśli to nie Ty, zignoruj tę wiadomość.</p>`,
    );
  }

  async sendPasswordResetEmail(to: string, link: string): Promise<void> {
    return this.sendMail(
      to,
      "Reset hasła w Modułowniku",
      `<p>Cześć!</p><p>Aby zresetować hasło, kliknij w poniższy link:</p><p><a href="${link}">${link}</a></p><p>Link jest ważny 1 godzinę. Jeśli nie prosiłeś o reset, zignoruj tę wiadomość.</p>`,
    );
  }
}
