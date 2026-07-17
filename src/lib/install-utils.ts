/**
 * Splits a SQL script into individual statements, respecting PostgreSQL dollar-quoting ($$ or $tag$).
 */
export function splitSqlStatements(sqlText: string): string[] {
  const statements: string[] = [];
  let currentStatement = "";
  let inDollarQuote = false;
  let dollarQuoteTag = "";

  const len = sqlText.length;
  for (let i = 0; i < len; i++) {
    const char = sqlText[i];

    // Handle double-dollar quotes ($$)
    if (char === "$" && i + 1 < len && sqlText[i + 1] === "$") {
      inDollarQuote = !inDollarQuote;
      currentStatement += "$$";
      i++; // skip next '$'
      continue;
    }

    // Handle named dollar quotes ($tag$)
    if (char === "$" && !inDollarQuote) {
      const nextDollar = sqlText.indexOf("$", i + 1);
      if (nextDollar !== -1 && nextDollar - i < 20) {
        const tag = sqlText.slice(i, nextDollar + 1);
        if (/^\$[a-zA-Z_0-9]*\$$/.test(tag)) {
          inDollarQuote = true;
          dollarQuoteTag = tag;
          currentStatement += tag;
          i = nextDollar;
          continue;
        }
      }
    } else if (char === "$" && inDollarQuote && dollarQuoteTag !== "") {
      if (sqlText.startsWith(dollarQuoteTag, i)) {
        inDollarQuote = false;
        currentStatement += dollarQuoteTag;
        i += dollarQuoteTag.length - 1;
        dollarQuoteTag = "";
        continue;
      }
    }

    if (char === ";" && !inDollarQuote) {
      currentStatement += char;
      const trimmed = currentStatement.trim();
      if (trimmed) {
        statements.push(trimmed);
      }
      currentStatement = "";
    } else {
      currentStatement += char;
    }
  }

  const trimmed = currentStatement.trim();
  if (trimmed) {
    statements.push(trimmed);
  }

  return statements;
}
