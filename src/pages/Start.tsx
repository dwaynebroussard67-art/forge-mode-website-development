import IntakeQuiz from "../components/IntakeQuiz";

/* /start — the five questions as a whole page, shareable as one link.
 * The same component opens over the home page for first-time visitors;
 * this route is for ads, QR codes, text messages and reps who want to
 * send somebody straight to the first question.                     */

export default function Start() {
  return <IntakeQuiz open standalone onClose={() => undefined} />;
}
