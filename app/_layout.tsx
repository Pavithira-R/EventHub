import React, { useEffect } from 'react';
import { Href, Stack, useGlobalSearchParams, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { Colors } from '../src/constants/Colors';
import { getRedirect } from '../src/utils/navigation';

function RootNavigation() {
  const { isAuthenticated, isOrganizer, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { returnTo } = useGlobalSearchParams<{ returnTo?: string }>();

  useEffect(() => {
    if (isLoading) return;

    const redirect = getRedirect(segments, { isAuthenticated, isOrganizer }, returnTo);
    if (redirect) router.replace(redirect as Href);
  }, [isAuthenticated, isOrganizer, isLoading, segments, returnTo]);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: Colors.surface,
          },
          headerTintColor: Colors.textPrimary,
          headerTitleStyle: {
            fontWeight: '600',
          },
          contentStyle: {
            backgroundColor: Colors.background,
          },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="event" options={{ headerShown: false }} />
        <Stack.Screen name="profile" options={{ headerShown: false }} />
        <Stack.Screen name="organizer" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigation />
    </AuthProvider>
  );
}
