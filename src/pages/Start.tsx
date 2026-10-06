import IntakeQuiz from "../components/IntakeQuiz";

/* /start — the optional five-question intake as a shareable, full-page
 * route. Homepage visitors see the hero first and choose the guided flow
 * from its CTA; this route is useful for ads, QR codes and direct links. */

export default function Start() {
  return <IntakeQuiz open standalone onClose={() => undefined} />;
}
