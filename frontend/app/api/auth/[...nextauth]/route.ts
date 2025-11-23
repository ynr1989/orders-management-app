import NextAuth, { type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import axios from "axios";

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL as string;

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      if (user.email) {
        try {
          await axios.post(`${backendUrl}/auth/sync`, {
            email: user.email,
            name: user.name,
            image: user.image,
          });
        } catch (e) {
          console.error("Failed to sync user", e);
        }
      }
      return true;
    },
    async session({ session }) {
      // You can customize the session here if needed
      return session;
    },
  },
};

const handler = NextAuth(authOptions);

// App Router requires named exports for HTTP methods:
export { handler as GET, handler as POST };
