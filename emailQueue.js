'use strict';
const Queue = require('bull');
const nodemailer = require('nodemailer');

// Redis-backed queue (survives server restarts)
const emailQueue = new Queue('email', {
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: Number(process.env.REDIS_PORT) || 6379,
  },
});

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

// Process jobs with concurrency = 5
emailQueue.process(5, async (job) => {
  const { to, subject, html } = job.data;
  await transporter.sendMail({
    from: process.env.MAIL_FROM || '"App" <no-reply@app.com>',
    to,
    subject,
    html,
  });
  console.log(`Email sent (job ${job.id})`);
});

// Jobs are retried with exponential backoff (see the options passed to emailQueue.add)
emailQueue.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed (attempt ${job.attemptsMade}):`, err.message);
});

module.exports = { emailQueue };
