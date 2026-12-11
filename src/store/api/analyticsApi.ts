import { baseApi } from "./baseApi";

export type QuestionChannel = "live_call" | "website_chat" | "api";

export interface QuestionAnalytics {
  id: string;
  channel: string;
  liveSessionId: string | null;
  productId: string | null;
  departmentId: number | null;
  question: string;
  category: string;
  wasAnswered: boolean;
  needsReview: boolean;
  knowledgeSearched: boolean;
  topSimilarity: number | null;
  matchCount: number;
  answerSnippet: string | null;
  askedBy: string | null;
  createdAt: string;
}

export interface CategoryBreakdown {
  category: string;
  count: number;
  unanswered: number;
}

export interface ChannelBreakdown {
  channel: string;
  count: number;
  unanswered: number;
}

export interface AnalyticsSummary {
  total: number;
  answered: number;
  needsReview: number;
  answerRate: number | null;
  byCategory: CategoryBreakdown[];
  byChannel: ChannelBreakdown[];
  recentNeedsReview: QuestionAnalytics[];
}

export interface SummaryFilters {
  channel?: QuestionChannel;
  departmentId?: number;
  productId?: string;
  from?: string;
  to?: string;
}

export interface CallAnalytics {
  liveSessionId: string;
  productId: string | null;
  productName: string | null;
  visitorName: string | null;
  visitorEmail: string | null;
  status: string | null;
  startedAt: string | null;
  endedAt: string | null;
  questionCount: number;
  answered: number;
  needsReview: number;
  firstAskedAt: string;
  lastAskedAt: string;
}

export interface CallFilters {
  departmentId?: number;
  productId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

export interface CallsPage {
  total: number;
  calls: CallAnalytics[];
}

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAnalyticsSummary: builder.query<AnalyticsSummary, SummaryFilters | void>({
      query: (filters) => ({
        url: "/analytics/summary",
        params: filters ?? undefined,
      }),
      providesTags: ["Analytics"],
    }),

    getAnalyticsCalls: builder.query<CallsPage, CallFilters | void>({
      query: (filters) => ({
        url: "/analytics/calls",
        params: filters ?? undefined,
      }),
      providesTags: ["Analytics"],
    }),

    getAnalyticsQuestionsForCall: builder.query<QuestionAnalytics[], string>({
      query: (liveSessionId) => ({
        url: "/analytics/questions",
        params: { liveSessionId, limit: 200 },
      }),
      transformResponse: (response: { questions: QuestionAnalytics[] }) => response.questions,
      providesTags: ["Analytics"],
    }),
  }),

  overrideExisting: false,
});

export const {
  useGetAnalyticsSummaryQuery,
  useGetAnalyticsCallsQuery,
  useGetAnalyticsQuestionsForCallQuery,
} = analyticsApi;
