// What every browser check gets: the helpers ../browser.ts builds round the app window.
import type assert from 'node:assert/strict';
import type { Page } from 'playwright-core';
import type { Design, Feature, FeatureType } from '../../src/model.ts';

/** A file the app saved: its suggested name and what was in it. */
export interface SavedFile { name: string; bytes: Buffer }

export interface App {
  page: Page;
  testDir: string;
  /** The questions (window.confirm) the app asked since the check started. */
  dialogs: string[];
  /** How the next questions are answered: yes (the default) or no. */
  answer(yes: boolean): void;
  /** Waits until the design on screen has been built. */
  idle(): Promise<unknown>;
  /** A clean start: nothing kept from an earlier check. */
  fresh(): Promise<void>;
  /** Runs a function in the app window and returns what it gave back. */
  state<R, A = undefined>(fn: (arg: A) => R | Promise<R>, arg?: A): Promise<R>;
  /** A copy of the design on screen. */
  design(): Promise<Design>;
  /** A copy of the first feature of this type (chassis, then pod), or null when there is none. */
  feature<T extends FeatureType>(type: T): Promise<Feature<T> | null>;
  /** Copies of the chassis features of this type. */
  features<T extends FeatureType>(type: T): Promise<Feature<T>[]>;
  /** The checks list of the built design. */
  notes(): Promise<{ ok: boolean; title: string }[]>;
  /** Opens a menu, and a tool of it. */
  tool(menu: string, tool?: string): Promise<void>;
  /** Opens every folded section of the panel. */
  unfold(): Promise<void>;
  /** A field of the open panel, by the end of its path (for example "thickness" or "car.wheelbase"). */
  field(ending: string): ReturnType<Page['locator']>;
  /** Types a value into a field and leaves it with Enter. */
  set(ending: string, value: string | number): Promise<void>;
  /** Clicks something that saves files, and returns the files that came out. */
  downloads(action: () => Promise<unknown>, count?: number): Promise<SavedFile[]>;
  /** The texts of the toasts on screen. */
  toasts(): Promise<string[]>;
  /** Writes a file into the test folder and returns its path. */
  tempFile(name: string, bytes: string | Uint8Array): Promise<string>;
  assert: typeof assert;
}

/** One browser check: its name, and what it does. */
export type BrowserCheck = [name: string, check: (app: App) => Promise<void>];
