export interface NavItem {
  label: string;
  to: string;
  external?: boolean;
  /** Rendered as a highlighted button in the top nav. */
  highlight?: boolean;
}

export const publicNav: NavItem[] = [
  { label: "Product", to: "/itl-ai#product" },
  { label: "Workspace", to: "/workspace" },
  // The highlighted button always points at the OTHER product page — TopNav swaps it on /itl-ai.
  { label: "ITL AI", to: "/itl-ai", highlight: true },
  { label: "Pricing", to: "/pricing" },
  { label: "About", to: "/about" },
  { label: "FAQ", to: "/faq" },
  { label: "Contact", to: "/contact" },
];

export const footerNav = {
  Product: [
    { label: "Ask Bot", to: "/itl-ai#ask" },
    { label: "Case Law Research", to: "/itl-ai#research" },
    { label: "Notice Reply", to: "/itl-ai#notice" },
    { label: "ITL AI", to: "/itl-ai" },
  ],
  Solutions: [
    { label: "For CAs", to: "/itl-ai#product" },
    { label: "For Advocates", to: "/itl-ai#product" },
    { label: "For In-house Teams", to: "/pricing" },
  ],
  Resources: [
    { label: "FAQ", to: "/faq" },
    { label: "About", to: "/about" },
    { label: "Contact", to: "/contact" },
  ],
  Legal: [
    { label: "Privacy Policy", to: "/privacy" },
    { label: "Terms of Service", to: "/terms" },
    { label: "Refund Policy", to: "/refund" },
    { label: "Cancellation Policy", to: "/cancellation" },
  ],
};
