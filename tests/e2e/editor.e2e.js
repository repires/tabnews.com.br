import { expect, test } from '@playwright/test';

import { createUser, logIn } from './database';

// The list icons of the toolbar: the unordered and ordered ones of bytemd, and the task one of its
// gfm plugin. Outside macOS the editor types into `contenteditable`, which jsdom doesn't implement.
const listButtons = [
  ['unordered', '.bytemd-toolbar-left [bytemd-tippy-path="8"]', '- a\n- b\n- c'],
  ['ordered', '.bytemd-toolbar-left [bytemd-tippy-path="9"]', '1. a\n2. b\n3. c'],
  ['task', '.bytemd-toolbar-left [bytemd-tippy-path="12"]', '- [ ] a\n- [ ] b\n- [ ] c'],
];

test.describe('Markdown editor', () => {
  for (const [name, selector, list] of listButtons) {
    // Pending until #2082 is merged: the buttons nest the list instead of removing it.
    test.fixme(`toggles the ${name} list of the selected lines`, async ({ context, page, isMobile }) => {
      await logIn(context, await createUser());
      await page.goto('/publicar');

      const editor = page.locator('.CodeMirror');
      const value = () => editor.evaluate((element) => element.CodeMirror.getValue());
      const button = page.locator(selector);
      const press = () => (isMobile ? button.tap() : button.click());

      await editor.evaluate((element) => {
        element.CodeMirror.setValue('a\nb\nc');
        element.CodeMirror.focus();
        element.CodeMirror.execCommand('selectAll');
      });

      expect(await editor.evaluate((element) => element.CodeMirror.getOption('inputStyle'))).toBe('contenteditable');

      await press();
      await expect.poll(value).toBe(list);

      await press();
      await expect.poll(value).toBe('a\nb\nc');
    });
  }
});
