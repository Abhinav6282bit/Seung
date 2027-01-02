import nodemailer from 'nodemailer';
import { Notification } from '../models/index.js';
import { env } from '../config/env.js';
import { sendPushToUser } from './pushService.js';

let transporter = null;
export function getChannelStatus() {
  return {
    in_app: true,
    email: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
    whatsapp: Boolean(env.WHATSAPP_API_URL && env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
    sms: Boolean(env.SMS_API_URL && env.SMS_API_KEY),
  };
}
function getEmailTransporter() {
  if (!getChannelStatus().email) return null;
  if (!transporter) transporter = nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } });
  return transporter;
}
export async function createInAppNotification({ userId, title, message, notificationType = 'general', relatedId = null, targetUrl = null }) {
  if (!userId) return { status: 'failed', detail: 'Missing recipient userId' };
  const doc = await Notification.create({ userId, title, message, notificationType, relatedId: relatedId ? String(relatedId) : null });
  const resolvedUrl = targetUrl || (notificationType === 'fee_reminder' || notificationType === 'payment_confirmed' ? '/student/fees' : '/');
  sendPushToUser({
    userId,
    title,
    message,
    url: resolvedUrl,
    tag: `seung-${notificationType}-${doc._id}`,
  }).catch(() => {});
  return { status: 'sent', detail: `notification:${doc._id}`, notification: doc };
}
export async function sendEmailNotification({ to, subject, text, html }) {
  const client = getEmailTransporter();
  if (!client) return { status: 'not_configured', detail: 'SMTP credentials are not configured.' };
  if (!to) return { status: 'failed', detail: 'Missing recipient email address.' };
  try {
    const info = await client.sendMail({ from: env.SMTP_FROM, to, subject, text, html: html || `<div style="font-family:sans-serif;white-space:pre-line">${text}</div>` });
    return { status: 'sent', detail: info.messageId };
  } catch (err) { return { status: 'failed', detail: err.message }; }
}
export async function sendWhatsAppMessage({ toPhone, message }) {
  if (!getChannelStatus().whatsapp) return { status: 'not_configured', detail: 'WhatsApp Business API credentials are not configured.' };
  if (!toPhone) return { status: 'failed', detail: 'Missing recipient phone number.' };
  try {
    const res = await fetch(`${env.WHATSAPP_API_URL.replace(/\/$/, '')}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: 'POST', headers: { Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to: toPhone.replace(/[^\d]/g, ''), type: 'text', text: { body: message } }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { status: 'failed', detail: body?.error?.message || `HTTP ${res.status}` };
    return { status: 'sent', detail: body?.messages?.[0]?.id || 'confirmed' };
  } catch (err) { return { status: 'failed', detail: err.message }; }
}
export async function sendSmsMessage({ toPhone, message }) {
  if (!getChannelStatus().sms) return { status: 'not_configured', detail: 'SMS provider credentials are not configured.' };
  if (!toPhone) return { status: 'failed', detail: 'Missing recipient phone number.' };
  try {
    const res = await fetch(env.SMS_API_URL, {
      method: 'POST', headers: { Authorization: `Bearer ${env.SMS_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender: env.SMS_SENDER_ID, to: toPhone, message }),
    });
    const text = await res.text();
    if (!res.ok) return { status: 'failed', detail: text || `HTTP ${res.status}` };
    return { status: 'sent', detail: text.slice(0, 200) };
  } catch (err) { return { status: 'failed', detail: err.message }; }
}
