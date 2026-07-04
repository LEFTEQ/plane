# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Django imports
from django.conf import settings
from django.db import models

# Module imports
from .project import ProjectBaseModel

# Third party imports
from plane.utils.html_processor import strip_tags


class WorkItemTemplate(ProjectBaseModel):
    """A reusable template that prefills a new work item's fields.

    Additive LEFTEQ fork feature. Kept in a single self-contained model so it
    stays conflict-free against upstream Plane releases.
    """

    PRIORITY_CHOICES = (
        ("urgent", "Urgent"),
        ("high", "High"),
        ("medium", "Medium"),
        ("low", "Low"),
        ("none", "None"),
    )

    name = models.CharField(max_length=255)

    # Prefilled work item title (optional).
    default_title = models.TextField(blank=True, default="")

    # Prefilled description (todo checklist etc.), mirrors the Issue fields.
    description = models.JSONField(blank=True, default=dict)
    description_html = models.TextField(blank=True, default="<p></p>")
    description_stripped = models.TextField(blank=True, null=True)
    description_binary = models.BinaryField(null=True)

    priority = models.CharField(max_length=30, choices=PRIORITY_CHOICES, default="none")

    state = models.ForeignKey(
        "db.State",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="work_item_templates",
    )
    default_labels = models.ManyToManyField(
        "db.Label",
        blank=True,
        related_name="work_item_templates",
    )
    default_assignees = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        blank=True,
        related_name="assigned_work_item_templates",
    )

    sort_order = models.FloatField(default=65535)

    class Meta:
        verbose_name = "Work Item Template"
        verbose_name_plural = "Work Item Templates"
        db_table = "work_item_templates"
        ordering = ("sort_order",)

    def save(self, *args, **kwargs):
        # Strip the html tags using html parser (mirror of Sticky/Issue).
        self.description_stripped = (
            None
            if (self.description_html == "" or self.description_html is None)
            else strip_tags(self.description_html)
        )
        if self._state.adding:
            last_id = WorkItemTemplate.objects.filter(project=self.project).aggregate(
                largest=models.Max("sort_order")
            )["largest"]
            if last_id is not None:
                self.sort_order = last_id + 10000

        super(WorkItemTemplate, self).save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} <{self.project.name}>"
