import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: "Tài khoản Kíp 3",
      credentials: {
        username: { label: "Tên đăng nhập", type: "text" },
        password: { label: "Mật khẩu", type: "password" },
      },
      async authorize(credentials) {
        const username = String(credentials?.username || "").trim().toLowerCase();
        const password = String(credentials?.password || "").trim();

        if (!username || !password) return null;

        // Tài khoản Admin mặc định phòng hờ khi sheet USERS chưa có dòng nào
        if (username === "admin" && password === "Su2021775") {
          return {
            id: "admin",
            name: "Nguyễn Quốc Sự",
            email: process.env.ADMIN_EMAIL || "admin@kip3-urea",
            role: "ADMIN",
          } as unknown as { id: string; name: string; email: string };
        }

        try {
          const sheets = getSheetsClient();
          const res = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: "USERS!A2:G",
          });
          const rows = res.data.values || [];
          const found = rows.find((r) => {
            const u = String(r[0] || "").trim().toLowerCase();
            const status = String(r[3] || "ACTIVE").trim().toUpperCase();
            const pass = String(r[4] || "").trim();
            return u === username && pass === password && status === "ACTIVE";
          });

          if (!found) return null;

          return {
            id: found[0],
            name: found[1] || found[0],
            email: found[0],
            role: (found[2] || "MEMBER").toUpperCase(),
          } as unknown as { id: string; name: string; email: string };
        } catch (err) {
          console.error("Login error:", err);
          return null;
        }
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as unknown as Record<string, unknown>).role as string || "MEMBER";
        token.accessToken = "SERVER_TOKEN";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session as unknown as Record<string, unknown>).role = token.role || "MEMBER";
        (session as unknown as Record<string, unknown>).accessToken = "SERVER_TOKEN";
      }
      return session;
    },
  },
});