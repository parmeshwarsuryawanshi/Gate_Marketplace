export type SiteComponent = { id: string; label: string };
export type SiteSection = { id: string; label: string; components: SiteComponent[] };
export type SitePage = { id: string; label: string; sections: SiteSection[] };
export type SiteCatalog = SitePage[];

export type ComponentChoice = { id: string; on: boolean };
export type SectionChoice = { id: string; on: boolean; components: ComponentChoice[] };
export type PageChoice = { id: string; on: boolean; sections: SectionChoice[] };
export type SitePlan = { pages: PageChoice[] };

export const STALL_CATALOG: SiteCatalog = [
  {
    id: "home",
    label: "Home",
    sections: [
      { id: "hero", label: "Name and promise", components: [
        { id: "name", label: "Stall name" },
        { id: "line", label: "One-line promise" },
        { id: "button", label: "Order button" },
      ]},
      { id: "featured", label: "Items ready today", components: [
        { id: "photo", label: "Photo" },
        { id: "price", label: "Price" },
      ]},
      { id: "steps", label: "How an order works", components: [
        { id: "pick", label: "Pick a stall" },
        { id: "place", label: "Place the order" },
        { id: "deliver", label: "They deliver" },
      ]},
      { id: "reviews", label: "Reviews", components: [
        { id: "score", label: "Rating" },
        { id: "words", label: "Review text" },
      ]},
    ],
  },
  {
    id: "menu",
    label: "Menu",
    sections: [
      { id: "categories", label: "Categories and products", components: [
        { id: "heading", label: "Category heading" },
        { id: "item", label: "Item name" },
        { id: "price", label: "Price" },
        { id: "detail", label: "Item detail" },
      ]},
      { id: "pay", label: "Delivery and pay", components: [
        { id: "area", label: "Delivery area" },
        { id: "till", label: "Pay the stall" },
      ]},
    ],
  },
  {
    id: "story",
    label: "The stall",
    sections: [
      { id: "about", label: "Who makes it", components: [{ id: "text", label: "Story" }] },
      { id: "sign", label: "Stall sign", components: [
        { id: "color", label: "Sign colour" },
        { id: "trade", label: "What they sell" },
      ]},
    ],
  },
  {
    id: "order",
    label: "How to order",
    sections: [
      { id: "steps", label: "The three steps", components: [
        { id: "pick", label: "Pick a stall" },
        { id: "place", label: "Place the order" },
        { id: "deliver", label: "They deliver" },
      ]},
      { id: "pay", label: "Payment", components: [{ id: "onDelivery", label: "Pay on delivery" }] },
      { id: "missed", label: "If they do not come", components: [{ id: "support", label: "Write to support" }] },
    ],
  },
  {
    id: "markets",
    label: "Markets",
    sections: [
      { id: "dates", label: "Dates nearby", components: [
        { id: "title", label: "Market name" },
        { id: "when", label: "Date" },
      ]},
      { id: "separate", label: "Delivery is separate", components: [{ id: "note", label: "Courtyard note" }] },
    ],
  },
  {
    id: "reviews",
    label: "Reviews",
    sections: [
      { id: "list", label: "Delivered-order reviews", components: [
        { id: "score", label: "Rating" },
        { id: "words", label: "Words" },
        { id: "who", label: "Customer and item" },
      ]},
    ],
  },
  {
    id: "contact",
    label: "Contact",
    sections: [
      { id: "reach", label: "Reach the stall", components: [
        { id: "phone", label: "Phone" },
        { id: "whatsapp", label: "WhatsApp" },
      ]},
      { id: "place", label: "Area", components: [{ id: "area", label: "Area and city" }] },
    ],
  },
];

export function defaultPlan(catalog: SiteCatalog = STALL_CATALOG): SitePlan {
  return {
    pages: catalog.map((page) => ({
      id: page.id,
      on: true,
      sections: page.sections.map((section) => ({
        id: section.id,
        on: true,
        components: section.components.map((component) => ({ id: component.id, on: true })),
      })),
    })),
  };
}

export function normalizePlan(value: unknown, catalog: SiteCatalog = STALL_CATALOG): SitePlan {
  const base = defaultPlan(catalog);
  if (!value || typeof value !== "object" || !Array.isArray((value as SitePlan).pages)) return base;
  const saved = (value as SitePlan).pages;
  return {
    pages: base.pages.map((page) => {
      const found = saved.find((item) => item.id === page.id);
      if (!found) return page;
      return {
        id: page.id,
        on: found.on !== false,
        sections: page.sections.map((section) => {
          const savedSection = found.sections?.find((item) => item.id === section.id);
          if (!savedSection) return section;
          return {
            id: section.id,
            on: savedSection.on !== false,
            components: section.components.map((component) => {
              const savedComponent = savedSection.components?.find((item) => item.id === component.id);
              return { id: component.id, on: savedComponent ? savedComponent.on !== false : true };
            }),
          };
        }),
      };
    }),
  };
}

export function pageChoice(plan: SitePlan, pageId: string) {
  return plan.pages.find((page) => page.id === pageId);
}

export function isOn(plan: SitePlan, pageId: string, sectionId?: string, componentId?: string) {
  const page = pageChoice(plan, pageId);
  if (!page?.on) return false;
  if (!sectionId) return true;
  const section = page.sections.find((item) => item.id === sectionId);
  if (!section?.on) return false;
  if (!componentId) return true;
  return section.components.find((item) => item.id === componentId)?.on !== false;
}

export function enabledPages(plan: SitePlan, catalog: SiteCatalog = STALL_CATALOG) {
  return catalog.filter((page) => pageChoice(plan, page.id)?.on);
}

export function pagePath(slug: string, pageId: string) {
  return pageId === "home" ? `/shops/${slug}` : `/shops/${slug}/${pageId}`;
}
