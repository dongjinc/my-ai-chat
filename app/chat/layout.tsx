import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "D-Yong AI",
  description: "New Generation AI Conversation Assistant",
};

export default function ChatLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <div className="min-h-full flex flex-col">
        {/* <CopilotKit runtimeUrl="/api/copilotkit"> */}
          {children}
        {/* </CopilotKit> */}
      </div>
  );
}
