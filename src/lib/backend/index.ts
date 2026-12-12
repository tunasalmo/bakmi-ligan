"use client";

import type { Backend } from "./types";
import { createDemoBackend } from "./demo";
import { createSupabaseBackend } from "./supabase";
import { supabaseConfigured } from "../supabase-client";

let backend: Backend | null = null;

/** Supabase bila env terisi, selain itu mode demo (localStorage). */
export function getBackend(): Backend {
  if (!backend) {
    backend = supabaseConfigured ? createSupabaseBackend() : createDemoBackend();
  }
  return backend;
}

export type { Backend } from "./types";
