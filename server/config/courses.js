const { courses: COURSES } = require("../../shared/courses.json");

const COURSE_CODES = COURSES.map(({ code }) => code);
const COURSE_SHEETS = COURSES.reduce((sheets, { code, spreadsheetId }) => {
  sheets[code] = spreadsheetId;
  return sheets;
}, {});

const getCourse = (courseCode) =>
  COURSES.find(({ code }) => code === courseCode);

module.exports = { COURSES, COURSE_CODES, COURSE_SHEETS, getCourse };
