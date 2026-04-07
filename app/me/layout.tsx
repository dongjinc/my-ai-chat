export const metadata = {
  title: '关于我 | 个人简历',
  description: '个人简介和简历展示',
};

export default function MeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-900">
      {children}
    </div>
  );
}
