import React from 'react';
import TriaxxLogoLarge from '@/assets/triaxx_logo_large.svg';
import { useTranslation } from 'react-i18next';
import { useGetProfileQuery } from '@/redux/api/settingsApi';

const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const { data: profileResponse } = useGetProfileQuery();
  const profile = profileResponse?.data;
  const displayName =
    profile?.full_name?.trim() ||
    `${profile?.first_name ?? ''} ${profile?.last_name ?? ''}`.trim() ||
    t('Employee');

  return (
    <div className="hidden lg:flex xl:flex 2xl:flex flex-col px-8 py-4 h-[calc(100vh-112px)] w-[100%]">
      <h1 className="text-3xl font-bold text-gray-800">
        {t('Welcome {{name}}!', { name: displayName })}
      </h1>
      <div className="flex-grow flex items-center justify-center">
        <img
          src={TriaxxLogoLarge}
          alt={t("TRIAXX Logo")}
          className="w-auto h-auto max-w-sm"
        />
      </div>
    </div>
  );
};

export default Dashboard;
