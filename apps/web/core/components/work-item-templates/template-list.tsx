/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// LEFTEQ fork: Work Item Templates feature.

import { useState } from "react";
import { observer } from "mobx-react";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { Pencil, Trash2 } from "lucide-react";
// plane imports
import { EUserPermissions, EUserPermissionsLevel } from "@plane/constants";
import { useTranslation } from "@plane/i18n";
import { Button } from "@plane/propel/button";
import { EmptyStateCompact } from "@plane/propel/empty-state";
import { Loader } from "@plane/ui";
// hooks
import { useWorkItemTemplate } from "@/hooks/store/use-work-item-template";
import { useUserPermissions } from "@/hooks/store/user";
// services
import type { TWorkItemTemplate } from "@/services/work-item-template.service";
// local imports
import { SettingsHeading } from "../settings/heading";
import { DeleteTemplateModal } from "./delete-template-modal";
import { TemplateFormModal } from "./template-form-modal";

export const ProjectSettingsTemplateList = observer(function ProjectSettingsTemplateList() {
  // router
  const { workspaceSlug, projectId } = useParams();
  // i18n
  const { t } = useTranslation();
  // states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<TWorkItemTemplate | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<TWorkItemTemplate | null>(null);
  // store hooks
  const { getTemplatesByProjectId, fetchTemplates } = useWorkItemTemplate();
  const { allowPermissions } = useUserPermissions();
  // derived values
  const isEditable = allowPermissions(
    [EUserPermissions.ADMIN, EUserPermissions.MEMBER],
    EUserPermissionsLevel.PROJECT
  );
  const templates = getTemplatesByProjectId(projectId?.toString());

  // fetch templates
  useSWR(
    workspaceSlug && projectId ? `PROJECT_WORK_ITEM_TEMPLATES_${workspaceSlug}_${projectId}` : null,
    workspaceSlug && projectId ? () => fetchTemplates(workspaceSlug.toString(), projectId.toString()) : null
  );

  const handleCreate = () => {
    setEditingTemplate(null);
    setIsFormOpen(true);
  };

  const handleEdit = (template: TWorkItemTemplate) => {
    setEditingTemplate(template);
    setIsFormOpen(true);
  };

  return (
    <>
      {isFormOpen && projectId && (
        <TemplateFormModal
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setEditingTemplate(null);
          }}
          projectId={projectId.toString()}
          data={editingTemplate}
        />
      )}
      <DeleteTemplateModal
        isOpen={!!deletingTemplate}
        data={deletingTemplate}
        onClose={() => setDeletingTemplate(null)}
      />
      <SettingsHeading
        title={t("project_settings.templates.heading")}
        description={t("project_settings.templates.description")}
        control={
          isEditable && (
            <Button variant="primary" size="lg" onClick={handleCreate}>
              {t("project_settings.templates.add_template")}
            </Button>
          )
        }
      />
      <div className="mt-6 w-full">
        {templates ? (
          templates.length === 0 ? (
            <EmptyStateCompact
              assetKey="label"
              assetClassName="size-20"
              title={t("project_settings.templates.empty_state.title")}
              description={t("project_settings.templates.empty_state.description")}
              actions={
                isEditable
                  ? [{ label: t("project_settings.templates.add_template"), onClick: handleCreate }]
                  : []
              }
              align="start"
              rootClassName="py-20"
            />
          ) : (
            <div className="flex flex-col">
              {templates.map((template) => (
                <div
                  key={template.id}
                  className="group flex items-center justify-between gap-2 border-b border-subtle py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-body-md-medium text-primary">{template.name}</p>
                    {template.default_title && (
                      <p className="truncate text-caption-sm-regular text-tertiary">{template.default_title}</p>
                    )}
                  </div>
                  {isEditable && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(template)}
                        className="grid size-7 place-items-center rounded text-tertiary hover:bg-layer-2 hover:text-secondary"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTemplate(template)}
                        className="grid size-7 place-items-center rounded text-tertiary hover:bg-layer-2 hover:text-danger"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          <Loader className="space-y-5">
            <Loader.Item height="42px" />
            <Loader.Item height="42px" />
            <Loader.Item height="42px" />
          </Loader>
        )}
      </div>
    </>
  );
});
