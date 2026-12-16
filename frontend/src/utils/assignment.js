export const responseTypes = {
  either: "Text, files, or both",
  file: "Files only",
  text: "Text only",
  both: "Text and files required",
};

export function assignmentForm(fields, files) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  for (const file of files) body.append("files", file);
  return body;
}
