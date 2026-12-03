export function displayTypography(rtl) {
  const styles = getComputedStyle(document.documentElement);
  const stack = styles.getPropertyValue(rtl ? "--museum-display-arabic" : "--museum-display-latin").trim();
  const families = [styles.getPropertyValue("--site-typeface").trim()];
  if (rtl) families.push("Amiri");

  function whenLoaded(weights, text, refresh) {
    const requests = weights.flatMap(weight => families.map(family => document.fonts.load(`${weight} 68px ${family}`, text)));
    Promise.allSettled(requests).then(results => {
      if (results.some(result => result.status === "fulfilled" && result.value.length)) refresh();
    });
  }

  return { stack, whenLoaded };
}
