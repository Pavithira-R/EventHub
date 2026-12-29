import React from 'react';
import { useRouter } from 'expo-router';
import { EmptyState } from './EmptyState';
import { ScreenContainer } from './ScreenContainer';

interface SignInPromptProps {
  title: string;
  description: string;
}

/** Shown to visitors in place of a screen that needs an account. */
export const SignInPrompt: React.FC<SignInPromptProps> = ({ title, description }) => {
  const router = useRouter();

  return (
    <ScreenContainer>
      <EmptyState
        icon="person-circle-outline"
        title={title}
        description={description}
        actionTitle="Sign In or Register"
        onAction={() => router.push('/(auth)/login')}
      />
    </ScreenContainer>
  );
};
