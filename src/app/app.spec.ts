import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { EDITOR_LOADER } from './shared/code-editor/code-editor';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: EDITOR_LOADER, useValue: () => Promise.reject(new Error('test')) }],
    }).compileComponents();
  });

  it('renders the minimalist shell with all 6 studio navigation tabs', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.brand-name')?.textContent?.trim()).toBe('Color Commander');
    const tabs = Array.from(el.querySelectorAll('.nav-tab')).map((b) => b.textContent?.trim());
    expect(tabs).toEqual(['Analyze', 'Color Wheel', 'Image', 'Gradient', 'Contrast', 'Explore']);
  });

  it('displays initial sample design system swatch cards', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const cards = el.querySelectorAll('.color-card');
    expect(cards.length).toBeGreaterThan(5);
  });

  it('switches studio tabs cleanly', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const exploreBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('.nav-tab')).find(
      (b) => b.textContent?.trim() === 'Explore',
    );
    exploreBtn?.click();
    fixture.detectChanges();
    expect(el.querySelector('app-explore-view')).not.toBeNull();
  });
});
