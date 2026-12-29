import { Alert, Platform } from 'react-native';

/**
 * Pop-up messages that work on phones and in the browser.
 *
 * React Native's Alert does nothing on web, so the browser's own dialogs are
 * used there.
 */

/** Shows a message and waits until it is closed. */
export function showMessage(title: string, message: string, buttonText = 'OK'): Promise<void> {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    Alert.alert(title, message, [{ text: buttonText, onPress: () => resolve() }], {
      onDismiss: () => resolve(),
    });
  });
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
}

/** Asks before an action that cannot be undone. Returns true when confirmed. */
export function confirmAction({
  title,
  message,
  confirmText,
  cancelText = 'Cancel',
}: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }

  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
      ],
      { onDismiss: () => resolve(false) }
    );
  });
}
