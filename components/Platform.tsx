"use client";
import { useEffect, useState, useRef, type FormEvent } from "react";
import {
  Crown,
  Home,
  Clapperboard,
  Users,
  ClipboardList,
  Search,
  LogIn,
  UserPlus,
  UserCircle,
  Bell,
  Play,
  ChevronLeft,
  ChevronRight,
  Film,
  Heart,
  MessageCircle,
  LogOut,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { configured, db } from "../lib/db";
import Admin from "./Admin";
import Player from "./Player";
type Project = {
  id: string;
  slug: string;
  title: string;
  description: string;
  cover?: string;
  banner?: string;
  status: string;
  featured: boolean;
  original_title?: string;
  year?: number;
  category_id?: string;
};
type Episode = {
  id: string;
  project_id: string;
  season: number;
  number: number;
  title: string;
  description: string;
  thumbnail?: string;
  publish_at: string;
  duration?: number;
};
type Slide = {
  id: string;
  title: string;
  description: string;
  image?: string;
  project_id?: string;
};
type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar?: string;
};
type Question = {
  id: string;
  category_id?: string;
  label: string;
  kind: string;
  options?: string[];
  required: boolean;
};
type Category = { id: string; name: string };
const discord = "https://monarch.eternalproduction.net/discord";
const projectLink = (p: Project) => "/projeler/" + p.slug;
const episodeLink = (p: Project, e: Episode) =>
  "/izle/" + p.slug + "/sezon-" + e.season + "/bolum-" + e.number;
function Cover({ url }: { url?: string }) {
  return (
    <div className="poster">
      {url ? (
        <img src={url} alt="" loading="lazy" />
      ) : (
        <Film size={45} strokeWidth={1.2} />
      )}
    </div>
  );
}
function ProjectCard({ p }: { p: Project }) {
  return (
    <Link className="card projectcard" href={projectLink(p)}>
      <Cover url={p.cover} />
      <div className="cardbody">
        <span className="badge">{p.status}</span>
        <h3>{p.title}</h3>
        <small className="muted">{p.original_title || "Monarch Dublaj"}</small>
