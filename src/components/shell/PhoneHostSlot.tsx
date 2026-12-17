interface PhoneHostSlotProps {
  currentUrl: string;
}

/**
 * Reserved mount point for the existing PBX Phone widget (CHECKLIST §A9).
 * Hidden on /call-center pages. Dial pad is intentionally out of scope.
 */
export function PhoneHostSlot({ currentUrl }: PhoneHostSlotProps) {
  if (currentUrl.startsWith('/call-center')) return null;

  return (
    <div
      id="scalenow-phone-host-slot"
      data-slot="phone-host"
      aria-hidden="true"
      className="fixed bottom-5 right-5 z-20 pointer-events-none"
    />
  );
}
