/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

// LEFTEQ fork: Work Item Templates feature.

import { set, sortBy } from "lodash-es";
import { action, makeObservable, observable, runInAction } from "mobx";
import { computedFn } from "mobx-utils";
// services
import type { TWorkItemTemplate } from "@/services/work-item-template.service";
import { WorkItemTemplateService } from "@/services/work-item-template.service";
// store
import type { CoreRootStore } from "./root.store";

export interface IWorkItemTemplateStore {
  // observables
  templateMap: Record<string, TWorkItemTemplate>;
  fetchedMap: Record<string, boolean>;
  // computed actions
  getTemplatesByProjectId: (projectId: string | undefined | null) => TWorkItemTemplate[] | undefined;
  getTemplateById: (templateId: string) => TWorkItemTemplate | null;
  // fetch actions
  fetchTemplates: (workspaceSlug: string, projectId: string) => Promise<TWorkItemTemplate[]>;
  // crud actions
  createTemplate: (
    workspaceSlug: string,
    projectId: string,
    data: Partial<TWorkItemTemplate>
  ) => Promise<TWorkItemTemplate>;
  updateTemplate: (
    workspaceSlug: string,
    projectId: string,
    templateId: string,
    data: Partial<TWorkItemTemplate>
  ) => Promise<TWorkItemTemplate>;
  deleteTemplate: (workspaceSlug: string, projectId: string, templateId: string) => Promise<void>;
}

export class WorkItemTemplateStore implements IWorkItemTemplateStore {
  // root store
  rootStore;
  // observables
  templateMap: Record<string, TWorkItemTemplate> = {};
  fetchedMap: Record<string, boolean> = {};
  // services
  workItemTemplateService;

  constructor(_rootStore: CoreRootStore) {
    makeObservable(this, {
      templateMap: observable,
      fetchedMap: observable,
      // actions
      fetchTemplates: action,
      createTemplate: action,
      updateTemplate: action,
      deleteTemplate: action,
    });

    // root store
    this.rootStore = _rootStore;
    // services
    this.workItemTemplateService = new WorkItemTemplateService();
  }

  /**
   * Returns the templates belonging to a specific project
   * @param projectId
   */
  getTemplatesByProjectId = computedFn((projectId: string | undefined | null) => {
    if (!projectId || !this.fetchedMap[projectId]) return;
    return sortBy(
      Object.values(this.templateMap).filter((template) => template?.project_id === projectId),
      "sort_order"
    );
  });

  /**
   * Returns template details from the map using the template id
   * @param templateId
   */
  getTemplateById = computedFn(
    (templateId: string): TWorkItemTemplate | null => this.templateMap?.[templateId] || null
  );

  /**
   * Fetches all the templates belonging to a specific project
   * @param workspaceSlug
   * @param projectId
   * @returns Promise<TWorkItemTemplate[]>
   */
  fetchTemplates = async (workspaceSlug: string, projectId: string) =>
    await this.workItemTemplateService.getTemplates(workspaceSlug, projectId).then((response) => {
      runInAction(() => {
        response.forEach((template) => {
          set(this.templateMap, [template.id], template);
        });
        set(this.fetchedMap, projectId, true);
      });
      return response;
    });

  /**
   * Creates a new template for a specific project and adds it to the store
   * @param workspaceSlug
   * @param projectId
   * @param data
   * @returns Promise<TWorkItemTemplate>
   */
  createTemplate = async (workspaceSlug: string, projectId: string, data: Partial<TWorkItemTemplate>) =>
    await this.workItemTemplateService.createTemplate(workspaceSlug, projectId, data).then((response) => {
      runInAction(() => {
        set(this.templateMap, [response.id], response);
      });
      return response;
    });

  /**
   * Updates a template for a specific project and updates it in the store
   * @param workspaceSlug
   * @param projectId
   * @param templateId
   * @param data
   * @returns Promise<TWorkItemTemplate>
   */
  updateTemplate = async (
    workspaceSlug: string,
    projectId: string,
    templateId: string,
    data: Partial<TWorkItemTemplate>
  ) => {
    const originalTemplate = this.templateMap[templateId];
    try {
      runInAction(() => {
        set(this.templateMap, [templateId], { ...originalTemplate, ...data });
      });
      const response = await this.workItemTemplateService.updateTemplate(workspaceSlug, projectId, templateId, data);
      runInAction(() => {
        set(this.templateMap, [templateId], response);
      });
      return response;
    } catch (error) {
      console.log("Failed to update work item template from store");
      runInAction(() => {
        set(this.templateMap, [templateId], originalTemplate);
      });
      throw error;
    }
  };

  /**
   * Deletes a template from the project and removes it from the templateMap object
   * @param workspaceSlug
   * @param projectId
   * @param templateId
   */
  deleteTemplate = async (workspaceSlug: string, projectId: string, templateId: string) => {
    if (!this.templateMap[templateId]) return;
    await this.workItemTemplateService.deleteTemplate(workspaceSlug, projectId, templateId).then(() => {
      runInAction(() => {
        delete this.templateMap[templateId];
      });
    });
  };
}
