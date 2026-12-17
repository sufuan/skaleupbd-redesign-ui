import type {
  CountingBasis,
  DashboardData,
  DashboardTabId,
  EarningsResponse,
} from '../../types/dashboard';
import { ActivityView } from './ActivityView';
import { CustomersTeamView } from './CustomersTeamView';
import { DashboardToolbar } from './DashboardToolbar';
import { DecisionView } from './DecisionView';
import { MarketingView } from './MarketingView';
import { MyDashboardView } from './MyDashboardView';
import { OperationsView } from './OperationsView';
import { OverviewView } from './OverviewView';
import { ProductsView } from './ProductsView';

interface DashboardPageProps {
  data: DashboardData;
  todayIso: string;
  activeTab: DashboardTabId;
  refreshing: boolean;
  earnings: EarningsResponse | null;
  earningsLoading: boolean;
  onSelectTab: (tab: DashboardTabId) => void;
  onSelectRange: (from: string, to: string) => void;
  onChangeBasis: (basis: CountingBasis) => void;
  onRefresh: () => void;
  onLoadEarnings: () => void;
  onNavigate: (href: string) => void;
}

export function DashboardPage({
  data,
  todayIso,
  activeTab,
  refreshing,
  earnings,
  earningsLoading,
  onSelectTab,
  onSelectRange,
  onChangeBasis,
  onRefresh,
  onLoadEarnings,
  onNavigate,
}: DashboardPageProps) {
  return (
    <div>
      <DashboardToolbar
        billing={data.billing}
        my={data.my}
        todayIso={todayIso}
        activeTab={activeTab}
        refreshing={refreshing}
        onSelectTab={onSelectTab}
        onSelectRange={onSelectRange}
        onRefresh={onRefresh}
        onNavigate={onNavigate}
      />

      {activeTab === 'My Dashboard' && (
        <MyDashboardView
          my={data.my}
          history={data.history}
          earnings={earnings}
          earningsLoading={earningsLoading}
          onChangeBasis={onChangeBasis}
          onLoadEarnings={onLoadEarnings}
        />
      )}

      {activeTab === 'Overview' && (
        <OverviewView ov={data.ov} my={data.my} />
      )}

      {activeTab === 'Decision' && (
        <DecisionView dc={data.dc} onNavigate={onNavigate} />
      )}

      {activeTab === 'Operations' && (
        <OperationsView ops={data.ops} onNavigate={onNavigate} />
      )}

      {activeTab === 'Products' && (
        <ProductsView prod={data.prod} my={data.my} />
      )}

      {activeTab === 'Marketing' && <MarketingView mkt={data.mkt} />}

      {activeTab === 'Customers & Team' && (
        <CustomersTeamView team={data.team} my={data.my} />
      )}

      {activeTab === 'Activity' && (
        <ActivityView act={data.act} my={data.my} />
      )}
    </div>
  );
}
