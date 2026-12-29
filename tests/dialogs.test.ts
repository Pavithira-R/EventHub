import { Alert, Platform } from 'react-native';
import { confirmAction, showMessage } from '../src/utils/dialogs';

const question = { title: 'Sign Out', message: 'Are you sure?', confirmText: 'Sign Out' };

describe('dialogs on a phone', () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const press = (label: string) =>
    alert.mock.lastCall?.[2]?.find((button) => button.text === label)?.onPress?.();

  beforeEach(() => alert.mockClear());

  it('confirms when the confirm button is pressed', async () => {
    const answer = confirmAction(question);
    press('Sign Out');
    await expect(answer).resolves.toBe(true);
  });

  it('does not confirm when cancelled or dismissed', async () => {
    const cancelled = confirmAction(question);
    press('Cancel');
    await expect(cancelled).resolves.toBe(false);

    const dismissed = confirmAction(question);
    alert.mock.lastCall?.[3]?.onDismiss?.();
    await expect(dismissed).resolves.toBe(false);
  });

  it('waits until a message is closed', async () => {
    const closed = showMessage('Saved', 'Your changes were saved.');
    press('OK');
    await expect(closed).resolves.toBeUndefined();
  });
});

describe('dialogs in the browser', () => {
  const phone = Platform.OS;

  beforeAll(() => {
    Platform.OS = 'web';
  });

  afterAll(() => {
    Platform.OS = phone;
  });

  it('uses the answer from the browser dialog', async () => {
    window.confirm = jest.fn().mockReturnValueOnce(true).mockReturnValueOnce(false);

    await expect(confirmAction(question)).resolves.toBe(true);
    await expect(confirmAction(question)).resolves.toBe(false);
    expect(window.confirm).toHaveBeenCalledWith('Sign Out\n\nAre you sure?');
  });

  it('shows messages in a browser dialog', async () => {
    window.alert = jest.fn();

    await showMessage('Saved', 'Your changes were saved.');

    expect(window.alert).toHaveBeenCalledWith('Saved\n\nYour changes were saved.');
  });
});
