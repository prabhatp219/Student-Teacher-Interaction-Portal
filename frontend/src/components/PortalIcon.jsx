import PropTypes from "prop-types";

const paths = {
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  send: "M3 3l18 9-18 9 3-9-3-9Zm3 9h15",
  logo: "M2 8l10-5 10 5-10 5L2 8Zm4 3v6q6 5 12 0v-6m4-3v8",
  dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  courses: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  assignments: "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 12h8m-8 4h5",
  messages: "M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 3V6q0-2 2-2ZM8 9h8m-8 4h5",
  buddy: "M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6",
  people: "M15 21v-2a6 6 0 0 0-12 0v2M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8Zm7 1a4 4 0 0 1 0 7m1 3q5 1 5 7",
  bell: "M4 17h16l-2-4V9a6 6 0 0 0-12 0v4l-2 4ZM10 20q2 3 4 0M12 2v1",
  calendar: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  next: "m9 6 6 6-6 6",
  logout: "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M5 5l14 14M5 19 19 5",
};
export default function PortalIcon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
PortalIcon.propTypes = { name: PropTypes.oneOf(Object.keys(paths)).isRequired, size: PropTypes.number };
