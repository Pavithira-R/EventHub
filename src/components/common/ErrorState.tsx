import React from 'react';
import { EmptyState } from './EmptyState';

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

/** Shown in place of content that could not be loaded. */
export const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry }) => (
  <EmptyState
    icon="cloud-offline-outline"
    title="Could Not Load"
    description={message}
    actionTitle="Try Again"
    onAction={onRetry}
  />
);
