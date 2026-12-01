import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Shubh Kankotri | Digital Wedding Invitation Studio',
  description: 'Create custom Gujarati & Indian digital wedding invitations with live preview, Razorpay checkout, and instant /couple-slug publishing.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Mukta+Vaani:wght@400;500;600&family=Rasa:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
