import type { Route } from "./+types/home";
import { Welcome } from "../welcome/welcome";
import BarcodeScanner from "~/barcode-scanner/barcode-scanner";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "New React Router App" },
    { name: "description", content: "Welcome to React Router!" },
  ];
}

export default function Home() {
  return <BarcodeScanner />;
}
