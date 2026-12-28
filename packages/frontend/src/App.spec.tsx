//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

// The app calls Fabric on mount; keep tests off the network.
vi.mock('@/lib/rayfin-client', () => ({
  getRayfinClient: () => new Promise(() => {}),
}));

import App from '@/App';

describe('App', () => {
  it('renders without throwing', () => {
    expect(() => render(<App />)).not.toThrow();
  });

  it('mounts content into the document', () => {
    render(<App />);
    expect(document.body).not.toBeEmptyDOMElement();
  });

  it('opens Settings from the gear and applies the chosen theme', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('radio', { name: 'Classic Blue' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Ocean' }));
    expect(document.documentElement.dataset.colorTheme).toBe('ocean');
  });
});
