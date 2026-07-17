export function validateReferenceFormat(formatStr: string): string | null {
  if (!formatStr) {
    return "Format string cannot be empty.";
  }

  // Ensure slashes, dashes, letters, numbers, and braces are the only chars allowed
  if (!/^[A-Za-z0-9\-\_\/\{\}\:]+$/.test(formatStr)) {
    return "Format string contains invalid characters. Only alphanumeric characters, dashes (-), underscores (_), slashes (/), colons (:), and curly braces ({ }) are allowed.";
  }

  // Count brace matching
  let openBraces = 0;
  for (let i = 0; i < formatStr.length; i++) {
    if (formatStr[i] === "{") {
      openBraces++;
      if (openBraces > 1) return "Malformed curly braces in format string.";
    } else if (formatStr[i] === "}") {
      openBraces--;
      if (openBraces < 0) return "Malformed curly braces in format string.";
    }
  }
  if (openBraces !== 0) {
    return "Malformed curly braces in format string (unclosed brace).";
  }

  const matches = formatStr.match(/{[^{}]+}/g) || [];
  
  for (const match of matches) {
    if (["{YYYY}", "{MM}", "{DD}", "{YYYYMMDD}"].includes(match)) {
      continue;
    }
    
    const dynamicMatch = match.match(/^{(NUM|ALPHA|MIX):(\d+)}$/);
    if (!dynamicMatch) {
      return `Invalid token format: "${match}". Only {YYYY}, {MM}, {DD}, {YYYYMMDD}, {NUM:N}, {ALPHA:N}, and {MIX:N} are supported (SEQ is not supported).`;
    }
    
    const count = parseInt(dynamicMatch[2], 10);
    if (count < 4 || count > 8) {
      return `Character count in token "${match}" must be between 4 and 8.`;
    }
  }

  return null;
}
