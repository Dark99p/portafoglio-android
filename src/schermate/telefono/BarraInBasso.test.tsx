import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BarraInBasso } from "./BarraInBasso";

describe("barra in basso del telefono", () => {
  it("segna la sezione aperta e mostra il pallino dei da controllare", () => {
    render(<BarraInBasso aperta="movimenti" daControllare={2} vai={() => {}} />);
    expect(screen.getByRole("button", { name: /Movimenti/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: /Panoramica/ })).not.toHaveAttribute("aria-current");
    expect(screen.getByText("2")).toBeVisible();
    expect(screen.getByText("(2 da controllare)")).toBeInTheDocument();
  });

  it("senza movimenti da controllare il pallino non c'è", () => {
    render(<BarraInBasso aperta="panoramica" daControllare={0} vai={() => {}} />);
    expect(screen.queryByText("0")).toBeNull();
  });

  it("toccando una voce si va a quella sezione", () => {
    const vai = vi.fn();
    render(<BarraInBasso aperta="panoramica" daControllare={0} vai={vai} />);
    fireEvent.click(screen.getByRole("button", { name: /Mesi/ }));
    expect(vai).toHaveBeenCalledWith("mesi");
  });
});
