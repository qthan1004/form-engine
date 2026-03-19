/**
 * format — Formats a string value according to a specified style.
 */
import type { EventHandler } from "../../types";

export const format: EventHandler = (context, args) => {
  const style = args?.style;

  if (!style || typeof context.value !== "string") {
    return context.value;
  }

  switch (style) {
    case "lowercase":
      return context.value.toLowerCase();
    case "uppercase":
      return context.value.toUpperCase();
    case "capitalize":
      return (
        context.value.charAt(0).toUpperCase() +
        context.value.slice(1).toLowerCase()
      );
    case "title":
      return context.value
        .split(" ")
        .map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
        )
        .join(" ");
    default:
      return context.value;
  }
};
