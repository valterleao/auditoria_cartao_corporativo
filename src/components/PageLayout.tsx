import { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/components/ui/pagination";

interface PageLayoutProps {
  title: string;
  description?: ReactNode;
  headerAction?: ReactNode;
  children: ReactNode;
  pagination?: {
    currentPage: number;
    totalPages: number;
    onPrevious: () => void;
    onNext: () => void;
    showInfo?: boolean;
    itemsPerPage?: number;
    totalItems?: number;
  };
}

export function PageLayout({
  title,
  description,
  headerAction,
  children,
  pagination,
}: PageLayoutProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-muted-foreground">{description}</p>
          )}
        </div>
        {headerAction && <div>{headerAction}</div>}
      </div>

      {/* Content */}
      {children}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Página {pagination.currentPage} de {pagination.totalPages}
                {pagination.showInfo && pagination.totalItems && pagination.itemsPerPage && (
                  <span className="ml-2">
                    • Mostrando{" "}
                    {Math.min(
                      pagination.itemsPerPage,
                      pagination.totalItems - (pagination.currentPage - 1) * pagination.itemsPerPage
                    )}{" "}
                    de {pagination.totalItems} itens
                  </span>
                )}
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <Button
                      variant="outline"
                      size="default"
                      onClick={pagination.onPrevious}
                      disabled={pagination.currentPage === 1}
                      className="gap-1"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Anterior</span>
                    </Button>
                  </PaginationItem>
                  <PaginationItem>
                    <Button
                      variant="outline"
                      size="default"
                      onClick={pagination.onNext}
                      disabled={pagination.currentPage === pagination.totalPages}
                      className="gap-1"
                    >
                      <span>Próxima</span>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

