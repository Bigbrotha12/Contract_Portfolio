import "@/styles/global.css";
import Header from "@/components/Header";
import Providers from "@/components/Providers";

export default function RootLayout({
    children,
  }: {
    children: React.ReactNode
  }) {
    return (
      <html lang="en">
        <body>
          <Header />
          <Providers>{children}</Providers>
        </body>
      </html>
    )
  }
