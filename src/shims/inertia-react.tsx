import React, { createContext, useContext, useEffect } from 'react';

export interface InertiaPageObject {
  component: string;
  props: Record<string, any>;
  url: string;
}

export interface RouterHandlers {
  get: (url: string, data?: Record<string, any>, options?: Record<string, any>) => void;
  post: (url: string, data?: Record<string, any>, options?: Record<string, any>) => void;
  visit: (url: string, options?: Record<string, any>) => void;
  reload: (options?: Record<string, any>) => void;
}

const PageContext = createContext<InertiaPageObject>({
  component: 'Dashboard',
  props: {},
  url: '/dashboard',
});

let activeHandlers: RouterHandlers = {
  get: () => {},
  post: () => {},
  visit: () => {},
  reload: () => {},
};

export function registerRouterHandlers(handlers: RouterHandlers) {
  activeHandlers = handlers;
}

export const router = {
  get(url: string, data: Record<string, any> = {}, options: Record<string, any> = {}) {
    activeHandlers.get(url, data, options);
  },
  post(url: string, data: Record<string, any> = {}, options: Record<string, any> = {}) {
    activeHandlers.post(url, data, options);
  },
  visit(url: string, options: Record<string, any> = {}) {
    activeHandlers.visit(url, options);
  },
  reload(options: Record<string, any> = {}) {
    activeHandlers.reload(options);
  },
};

export function usePage(): InertiaPageObject {
  return useContext(PageContext);
}

export function Head({ title }: { title?: string; children?: React.ReactNode }) {
  useEffect(() => {
    if (title) {
      document.title = `${title} - Scalenow Bd`;
    }
  }, [title]);
  return null;
}

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href?: string;
  method?: string;
  as?: 'a' | 'button';
  data?: Record<string, any>;
  preserveScroll?: boolean;
  children?: React.ReactNode;
}

export function Link({
  href = '#',
  method = 'get',
  as = 'a',
  data,
  onClick,
  children,
  ...rest
}: LinkProps) {
  const handleAction = (e: React.MouseEvent<any>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    e.preventDefault();
    if (method.toLowerCase() === 'post') {
      router.post(href, data ?? {});
    } else {
      router.visit(href);
    }
  };

  if (as === 'button') {
    const { type, ...buttonRest } = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
    return (
      <button type={type ?? 'button'} onClick={handleAction} {...buttonRest}>
        {children}
      </button>
    );
  }

  return (
    <a href={href} onClick={handleAction} {...rest}>
      {children}
    </a>
  );
}

export function InertiaPreviewProvider({
  page,
  children,
}: {
  page: InertiaPageObject;
  children: React.ReactNode;
}) {
  return <PageContext.Provider value={page}>{children}</PageContext.Provider>;
}
