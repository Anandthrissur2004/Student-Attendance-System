import courseData from "../../../shared/courses.json";

export const COURSES = courseData.courses;
export const COURSE_CODES = COURSES.map(({ code }) => code);

export const getCourse = (courseCode) =>
  COURSES.find(({ code }) => code === courseCode);

export const getCourseSheetUrl = (courseCode, semester) => {
  const course = getCourse(courseCode);
  if (!course) return null;

  const baseUrl = `https://docs.google.com/spreadsheets/d/${course.spreadsheetId}/edit`;
  const semesterNumber = Number.parseInt(semester, 10);
  if (!semester || Number.isNaN(semesterNumber)) {
    return `${baseUrl}?usp=sharing`;
  }

  const sheet = course.semesterSheets.find(({ semesters }) =>
    semesters.includes(semesterNumber)
  );
  return sheet ? `${baseUrl}?gid=${sheet.gid}#gid=${sheet.gid}` : `${baseUrl}?usp=sharing`;
};
