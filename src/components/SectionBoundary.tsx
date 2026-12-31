"use client";

import { CloudAlert } from "lucide-react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { Component, startTransition, Suspense, type ReactNode } from "react";

function Problem({ what, reset }: { what: string; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="card blank" role="alert">
      <span className="hue-disc hue-peach">
        <CloudAlert size={22} aria-hidden />
      </span>
      <h2>We could not load {what}</h2>
      <p>The rest of the page still works. Please try again in a moment.</p>
      <button
        type="button"
        className="btn btn-outline"
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
      >
        Try again
      </button>
    </div>
  );
}

interface Props {
  what: string;
  loading: ReactNode;
  children: ReactNode;
}

/** Lets one part of a page load, or fail, without taking the rest with it. */
export default class SectionBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError(error: unknown) {
    // Redirects after a form travel as errors in Next.js. They are passed on, or the
    // section would report a failure although the action worked.
    unstable_rethrow(error);
    return { failed: true };
  }
  render() {
    if (this.state.failed) return <Problem what={this.props.what} reset={() => this.setState({ failed: false })} />;
    return <Suspense fallback={this.props.loading}>{this.props.children}</Suspense>;
  }
}
