import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ContactDto } from './dto/Contact/ContactDto';
import { BrevoClient } from '@getbrevo/brevo';

@Injectable()
export class ContactService {
  constructor(private configService: ConfigService) {}

  async sendMail(contactDto: ContactDto) {
    const brevoApiKey = this.configService.get<string>('BREVO_API_KEY');
    if (!brevoApiKey) {
      throw new Error('BREVO_API_KEY is not defined in environment variables');
    }

    const brevoSenderEmail =
      this.configService.get<string>('BREVO_SENDER_EMAIL');
    const brevoSenderName = this.configService.get<string>('BREVO_SENDER_NAME');
    const recipientEmail = this.configService.get<string>(
      'BREVO_RECIPIENT_EMAIL',
    );

    if (!brevoSenderEmail || !brevoSenderName) {
      throw new Error(
        'BREVO_SENDER_EMAIL and BREVO_SENDER_NAME must be defined in environment variables',
      );
    }

    if (!recipientEmail) {
      throw new Error(
        'BREVO_RECIPIENT_EMAIL is not defined in environment variables',
      );
    }

    const client = new BrevoClient({ apiKey: brevoApiKey });

    try {
      await client.transactionalEmails.sendTransacEmail({
        htmlContent: `
          <h2>Nouveau contact</h2>

          <p><strong>Nom :</strong> ${contactDto.fullName}</p>

          <p><strong>Organisation :</strong> ${
            contactDto.organization || 'Non renseignée'
          }</p>

          <p><strong>Email :</strong> ${contactDto.email}</p>

          <p><strong>Téléphone :</strong> ${contactDto.phone}</p>

          <p><strong>Service :</strong> ${contactDto.service}</p>

          <p><strong>Message :</strong></p>

          <p>${contactDto.message}</p>
        `,
        sender: {
          name: brevoSenderName,
          email: brevoSenderEmail,
        },
        subject: `Nouveau message de ${contactDto.fullName}`,
        to: [{ email: recipientEmail }],
      });
    } catch (error) {
      console.error('Brevo API error:', error);
      throw new HttpException(
        "Échec de l'envoi de l'email",
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      message: 'Email envoyé avec succès',
    };
  }
}
