import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
}

export default function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-6">
      <div className="h-12 w-12 rounded-full bg-mint text-brand flex items-center justify-center mb-4">
        {icon}
      </div>
      <p className="font-medium text-gray-900 mb-1">{title}</p>
      <p className="text-sm text-gray-400 max-w-xs">{description}</p>
    </div>
  );
}