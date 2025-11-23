import './globals.css';
import { ReactNode } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from './api/auth/[...nextauth]/route';
import Link from 'next/link';
import { Button } from '../components/ui/button';

export default async function RootLayout({
  children
}: {
  children: ReactNode;
}) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <header className="border-b bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between p-4">
            <Link href="/orders" className="font-semibold">
              Orders
            </Link>
            <div className="flex items-center gap-3 text-sm">
              {session?.user ? (
                <>
                  {session.user.image && (
                    <img
                      src={session.user.image}
                      alt="avatar"
                      className="h-8 w-8 rounded-full"
                    />
                  )}
                  <span>{session.user.email}</span>
                  <form action="/api/auth/signout" method="post">
                    <Button type="submit">Sign out</Button>
                  </form>
                </>
              ) : (
                <form action="/api/auth/signin/google" method="post">
                  <Button type="submit">Sign in with Google</Button>
                </form>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-5xl p-4">{children}</main>
      </body>
    </html>
  );
}
