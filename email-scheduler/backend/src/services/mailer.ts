import nodemailer from "nodemailer";
import { env } from "../config/env";

/**
 * Ethereal is a fake SMTP catcher, not a real mail provider — it accepts
 * mail from any "from" address on one shared test account. That's why
 * "multiple senders" here means multiple From: header values, not
 * multiple real SMTP credentials. In a production swap-in, each Sender
 * row would carry its own SMTP credentials instead.
 */
export const transporter = nodemailer.createTransport({
  host: "smtp.ethereal.email",
  port: 587,
  secure: false,
  auth: {
    user: env.etherealUser,
    pass: env.etherealPass,
  },
});

export interface SendEmailInput {
  fromAddress: string;
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail(input: SendEmailInput) {
  const info = await transporter.sendMail({
    from: input.fromAddress,
    to: input.to,
    subject: input.subject,
    html: input.html,
  });

  // previewUrl only works for Ethereal accounts — useful for demoing sends
  // without a real inbox. Returns undefined for non-Ethereal transports.
  const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;

  return { messageId: info.messageId, previewUrl };
}