import { RiBookOpenFill, RiBookOpenLine, RiNotification3Line } from "@remixicon/react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AnimatedRemixIcon } from "./animated-remix-icon";

describe("AnimatedRemixIcon", () => {
  it("dekoratif secara default (aria-hidden)", () => {
    const { container } = render(<AnimatedRemixIcon icon={RiNotification3Line} />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("memberi role img + label bila ikon-only", () => {
    render(<AnimatedRemixIcon icon={RiNotification3Line} label="Notifikasi" />);
    expect(screen.getByRole("img", { name: "Notifikasi" })).toBeInTheDocument();
  });

  it("memakai ikon Fill dan warna brand saat aktif", () => {
    const { container } = render(
      <AnimatedRemixIcon icon={RiBookOpenLine} activeIcon={RiBookOpenFill} animation="morph" active />,
    );
    const root = container.firstElementChild;
    expect(root).toHaveAttribute("data-active", "true");
    expect(root).toHaveClass("text-brand");
  });

  it("menghormati ukuran", () => {
    const { container } = render(<AnimatedRemixIcon icon={RiBookOpenLine} size={28} />);
    expect(container.firstElementChild).toHaveStyle({ width: "28px", height: "28px" });
    expect(container.querySelector("svg")).toHaveAttribute("width", "28");
  });
});
