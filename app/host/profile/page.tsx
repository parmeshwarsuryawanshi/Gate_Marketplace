"use client";

import { newId } from "@/components/market-store";
import { useMarket } from "@/components/market-provider";
import { Note, btnGhost, btnPrimary, field } from "@/components/ui";
import { placeLabel } from "@/lib/format";
import type { HostKind, VenueKind } from "@/lib/types";
import Link from "next/link";
import { useState, type ReactNode } from "react";

export default function EditHostProfilePage() {
  const { state, setHostProfile, savePlace, removePlace } = useMarket();
  const profile = state.hostProfile;
  const [name, setName] = useState(profile.name);
  const [city, setCity] = useState(profile.city);
  const [bio, setBio] = useState(profile.bio);
  const [kind, setKind] = useState<HostKind>(profile.kind);
  const [note, setNote] = useState<string | null>(null);

  const [placeName, setPlaceName] = useState("");
  const [placeKind, setPlaceKind] = useState<VenueKind>("mall");
  const [area, setArea] = useState("Hadapsar");
  const [address, setAddress] = useState("");
  const [about, setAbout] = useState("");

  function saveProfile() {
    if (!name.trim()) {
      setNote("Add the name sellers will see. A society committee, a mall desk, or your agency.");
      return;
    }
    setHostProfile({
      name: name.trim(),
      city: city.trim() || "Pune",
      bio: bio.trim(),
      kind,
    });
    setNote("Profile saved. Add a place, then publish a market.");
  }

  function addPlace() {
    if (!placeName.trim()) {
      setNote("Name the place. Amanora Mall, a society, an office, or a lawn.");
      return;
    }
    savePlace({
      id: newId("venue"),
      name: placeName.trim(),
      kind: placeKind,
      area: area.trim() || "Pune",
      city: city.trim() || "Pune",
      address: address.trim() || `${placeName.trim()}, ${area.trim() || "Pune"}`,
      about: about.trim(),
    });
    setPlaceName("");
    setAddress("");
    setAbout("");
    setNote("Place added. It shows on Places, and you can publish a market there.");
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8">
      <Link href="/host" className="text-sm text-muted">
        Host desk
      </Link>
      <h1 className="mt-2 font-display text-5xl leading-none">Your host website</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        This name, the story, and the places are the public website. Stallers book from it. The live address is your host page. A custom domain is not registered here.
      </p>

      <div className="mt-4 flex flex-wrap gap-2.5">
        <Link
          href="/studio?type=host"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f7a4d] px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-110"
        >
          <span>⚡</span> Open 75-Section Host Website Builder
        </Link>
        <Link href={`/hosts/${state.account?.hostId || "host_amanora"}`} className={`${btnGhost} text-xs font-bold`}>
          View Public Host Page ↗
        </Link>
      </div>

      <div className="mt-6 grid gap-4 rounded-3xl border border-line bg-card p-4">
        <Field label="Host name">
          <input className={field} value={name} onChange={(input) => setName(input.target.value)} placeholder="Amanora Experiences" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City">
            <input className={field} value={city} onChange={(input) => setCity(input.target.value)} />
          </Field>
          <Field label="You are">
            <select className={field} value={kind} onChange={(input) => setKind(input.target.value as HostKind)}>
              <option value="venue_team">The venue itself</option>
              <option value="agency">An agency the venue hired</option>
            </select>
          </Field>
        </div>
        <Field label="About">
          <textarea
            className={`${field} min-h-24`}
            value={bio}
            onChange={(input) => setBio(input.target.value)}
            placeholder="Weekend courtyard markets. Sellers book a stall, you check them in on Saturday."
          />
        </Field>
        <button type="button" className={btnPrimary} onClick={saveProfile}>
          Save profile
        </button>
      </div>

      <h2 className="mt-10 font-display text-3xl">Your places</h2>
      {state.places.filter((place) => place.ownerId === state.actorId).length === 0 ? (
        <p className="mt-2 text-sm text-muted">No place yet. Add the mall, society, office, or lawn you can use.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {state.places.filter((place) => place.ownerId === state.actorId).map((place) => (
            <li key={place.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3">
              <div>
                <p className="font-medium">{place.name}</p>
                <p className="text-sm text-muted">
                  {placeLabel(place.kind)} · {place.area}
                </p>
              </div>
              <button type="button" className={btnGhost} onClick={() => removePlace(place.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid gap-4 rounded-3xl border border-line bg-card p-4">
        <Field label="Place name">
          <input className={field} value={placeName} onChange={(input) => setPlaceName(input.target.value)} placeholder="Amanora Mall" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kind">
            <select className={field} value={placeKind} onChange={(input) => setPlaceKind(input.target.value as VenueKind)}>
              <option value="mall">Mall</option>
              <option value="society">Society</option>
              <option value="corporate">Corporate office</option>
              <option value="lawn">Lawn or open ground</option>
            </select>
          </Field>
          <Field label="Area">
            <input className={field} value={area} onChange={(input) => setArea(input.target.value)} />
          </Field>
        </div>
        <Field label="Address">
          <input className={field} value={address} onChange={(input) => setAddress(input.target.value)} placeholder="Hadapsar, Pune" />
        </Field>
        <Field label="What sellers should know">
          <textarea className={`${field} min-h-20`} value={about} onChange={(input) => setAbout(input.target.value)} />
        </Field>
        <button type="button" className={btnGhost} onClick={addPlace}>
          Add place
        </button>
      </div>
      <Note>{note}</Note>
      <Link href="/host/new" className={`${btnPrimary} mt-6`}>
        Publish a market
      </Link>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <div className="mt-1 font-normal">{children}</div>
    </label>
  );
}
