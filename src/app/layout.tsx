import "@/styles/global.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { HeaderConstants, FooterConstants } from "@/app/constants";

export default function RootLayout({
    children,
  }: {
    children: React.ReactNode
  }) {
    return (
      <html lang="en">
        <body>
          <Header {...HeaderConstants}  />
          {children}
          <Footer {...FooterConstants} />
        </body>
      </html>
    )
  }