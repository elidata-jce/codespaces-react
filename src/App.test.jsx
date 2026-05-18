import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import AboutUs from './pages/AboutUs';

test('about page renders', () => {
  render(<AboutUs />);
  expect(screen.getByText('About Us')).toBeDefined();
});
