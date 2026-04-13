'use client'

import * as React from 'react'
import { GripVertical } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

export type KanbanMoveItemArgs<TColumnId extends string = string> = {
  itemId: string
  fromColumnId: TColumnId
  toColumnId: TColumnId
}

export type KanbanColumnData<TItem, TColumnId extends string = string> = {
  id: TColumnId
  title: React.ReactNode
  description?: React.ReactNode
  items: readonly TItem[]
  count?: React.ReactNode
  action?: React.ReactNode
  emptyState?: React.ReactNode
  className?: string
  headerClassName?: string
  contentClassName?: string
}

export type KanbanCardRenderState<TColumnId extends string = string> = {
  columnId: TColumnId
  dragging: boolean
  dragHandleProps: React.HTMLAttributes<HTMLElement>
  moveToColumn: (nextColumnId: TColumnId) => void
}

type KanbanEmptyStateProps = React.ComponentProps<typeof Empty> & {
  title: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  action?: React.ReactNode
}

export function KanbanEmptyState({
  className,
  title,
  description,
  icon,
  action,
  ...props
}: KanbanEmptyStateProps) {
  return (
    <Empty
      data-slot="kanban-empty"
      className={cn('min-h-[13rem] border-border/70 bg-card/70 px-4 py-6 shadow-none', className)}
      {...props}
    >
      <EmptyHeader>
        {icon ? <EmptyMedia variant="icon">{icon}</EmptyMedia> : null}
        <EmptyTitle>{title}</EmptyTitle>
        {description ? <EmptyDescription>{description}</EmptyDescription> : null}
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  )
}

type KanbanColumnProps = React.ComponentProps<'section'> & {
  title: React.ReactNode
  description?: React.ReactNode
  count?: React.ReactNode
  action?: React.ReactNode
  isDropTarget?: boolean
  headerClassName?: string
  contentClassName?: string
}

export function KanbanColumn({
  className,
  headerClassName,
  contentClassName,
  title,
  description,
  count,
  action,
  isDropTarget,
  children,
  ...props
}: KanbanColumnProps) {
  return (
    <section
      data-slot="kanban-column"
      data-drop-target={isDropTarget ? 'true' : 'false'}
      className={cn(
        'group relative flex min-h-[32rem] flex-col overflow-hidden rounded-[var(--ui-card-radius)] border border-border/70 bg-card/95 shadow-sm transition-[transform,border-color,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
        isDropTarget && 'border-accent bg-accent/5 shadow-lg shadow-accent/10',
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          'relative z-10 flex items-start justify-between gap-3 border-b border-border/60 px-4 pb-3 pt-4 transition-colors group-hover:border-accent/30',
          headerClassName,
        )}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {count !== undefined ? (
              <Badge variant="secondary" className="rounded-full px-3 py-1.5 text-xs">
                {count}
              </Badge>
            ) : null}
          </div>
          {description ? <p className="text-xs leading-5 text-muted-foreground">{description}</p> : null}
        </div>

        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      <Separator className="bg-border/60" />

      <div
        className={cn(
          'relative z-10 flex flex-1 flex-col gap-3 px-4 py-4 transition-[background-color] duration-300',
          contentClassName,
        )}
      >
        {children}
      </div>

      {isDropTarget ? (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-accent/10 via-transparent to-transparent opacity-100 transition-opacity duration-300" />
      ) : null}
    </section>
  )
}

type KanbanCardProps = React.ComponentProps<typeof Card> & {
  title?: React.ReactNode
  description?: React.ReactNode
  header?: React.ReactNode
  meta?: React.ReactNode
  actions?: React.ReactNode
  footer?: React.ReactNode
  dragging?: boolean
  dragHandleLabel?: string
  dragHandleProps?: React.HTMLAttributes<HTMLElement>
}

export function KanbanCard({
  className,
  title,
  description,
  header,
  meta,
  actions,
  footer,
  children,
  dragging,
  dragHandleLabel = 'Drag card',
  dragHandleProps,
  ...props
}: KanbanCardProps) {
  const { className: dragHandleClassName, ...restDragHandleProps } = dragHandleProps ?? {}

  return (
    <Card
      data-slot="kanban-card"
      data-dragging={dragging ? 'true' : 'false'}
      className={cn(
        'group gap-4 overflow-hidden rounded-[var(--ui-card-radius)] border border-border/70 bg-card/95 py-4 shadow-sm transition-[transform,border-color,box-shadow,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-lg motion-reduce:transition-none',
        dragging && 'opacity-60 ring-2 ring-accent/30',
        className,
      )}
      {...props}
    >
      {header ? (
        <CardHeader className="px-4 pb-0 pt-0">{header}</CardHeader>
      ) : (
        <CardHeader className="gap-3 px-4 pb-0 pt-0">
          <div className="flex items-start gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={dragHandleLabel}
              title={dragHandleLabel}
              className={cn(
                'shrink-0 cursor-grab rounded-[calc(var(--radius)-2px)] border-border/60 bg-secondary/40 text-muted-foreground hover:border-accent/30 hover:bg-accent/10 hover:text-foreground active:cursor-grabbing',
                dragHandleClassName,
              )}
              {...restDragHandleProps}
            >
              <GripVertical className="h-4 w-4" />
            </Button>

            <div className="min-w-0 flex-1 space-y-1">
              {title ? (
                <CardTitle className="truncate text-base leading-none">{title}</CardTitle>
              ) : null}
              {description ? (
                <CardDescription className="truncate text-sm font-medium text-foreground">
                  {description}
                </CardDescription>
              ) : null}
              {meta ? <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">{meta}</div> : null}
            </div>

            {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
          </div>
        </CardHeader>
      )}

      {children ? (
        <CardContent className="space-y-3 px-4 pt-0">{children}</CardContent>
      ) : null}

      {footer ? <CardFooter className="px-4 pt-0">{footer}</CardFooter> : null}
    </Card>
  )
}

type KanbanBoardProps<TItem, TColumnId extends string = string> = {
  columns: readonly KanbanColumnData<TItem, TColumnId>[]
  getItemId: (item: TItem) => string
  renderCard: (item: TItem, state: KanbanCardRenderState<TColumnId>) => React.ReactNode
  onMoveItem: (args: KanbanMoveItemArgs<TColumnId>) => void | Promise<void>
  getItemLabel?: (item: TItem) => string
  boardClassName?: string
  columnsClassName?: string
  columnClassName?: string
  minColumnWidth?: string
  emptyStateTitle?: React.ReactNode
  emptyStateDescription?: React.ReactNode
  emptyStateAction?: React.ReactNode
  emptyStateIcon?: React.ReactNode
  className?: string
}

export function KanbanBoard<TItem, TColumnId extends string = string>({
  columns,
  getItemId,
  renderCard,
  onMoveItem,
  getItemLabel,
  boardClassName,
  columnsClassName,
  columnClassName,
  minColumnWidth = '18rem',
  emptyStateTitle = 'Nothing here yet',
  emptyStateDescription = 'Drop a card here or create the first item in this column.',
  emptyStateAction,
  emptyStateIcon,
  className,
}: KanbanBoardProps<TItem, TColumnId>) {
  const [draggingItemId, setDraggingItemId] = React.useState<string | null>(null)
  const [draggingFromColumnId, setDraggingFromColumnId] = React.useState<TColumnId | null>(null)
  const [dropColumnId, setDropColumnId] = React.useState<TColumnId | null>(null)

  const clearDragState = () => {
    setDraggingItemId(null)
    setDraggingFromColumnId(null)
    setDropColumnId(null)
  }

  const findColumnIdForItem = (itemId: string) => {
    for (const column of columns) {
      if (column.items.some((item) => getItemId(item) === itemId)) {
        return column.id
      }
    }

    return null
  }

  const moveItem = async (itemId: string, fromColumnId: TColumnId, toColumnId: TColumnId) => {
    if (fromColumnId === toColumnId) {
      clearDragState()
      return
    }

    try {
      await onMoveItem({ itemId, fromColumnId, toColumnId })
    } finally {
      clearDragState()
    }
  }

  const startDrag = (itemId: string, fromColumnId: TColumnId) => (event: React.DragEvent<HTMLElement>) => {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', itemId)
    setDraggingItemId(itemId)
    setDraggingFromColumnId(fromColumnId)
    setDropColumnId(fromColumnId)
  }

  const endDrag = () => {
    clearDragState()
  }

  if (columns.length === 0) {
    return (
      <KanbanEmptyState
        className={className}
        title={emptyStateTitle}
        description={emptyStateDescription}
        action={emptyStateAction}
        icon={emptyStateIcon}
      />
    )
  }

  return (
    <ScrollArea className={cn('w-full', className)}>
      <div
        data-slot="kanban-board"
        role="list"
        className={cn('grid min-w-full grid-flow-col gap-4 pb-2 pt-1', boardClassName, columnsClassName)}
        style={{ gridAutoColumns: `minmax(${minColumnWidth}, 1fr)` }}
      >
        {columns.map((column) => {
          const isDropTarget = dropColumnId === column.id
          const count = column.count ?? column.items.length

          return (
            <KanbanColumn
              key={column.id}
              title={column.title}
              description={column.description}
              count={count}
              action={column.action}
              isDropTarget={isDropTarget}
              className={cn(column.className, columnClassName)}
              headerClassName={column.headerClassName}
              contentClassName={column.contentClassName}
              onDragOver={(event) => {
                event.preventDefault()

                if (draggingItemId) {
                  setDropColumnId(column.id)
                }
              }}
              onDragLeave={(event) => {
                const relatedTarget = event.relatedTarget

                if (relatedTarget instanceof Node && event.currentTarget.contains(relatedTarget)) {
                  return
                }

                setDropColumnId((current) => (current === column.id ? null : current))
              }}
              onDrop={(event) => {
                event.preventDefault()

                const droppedItemId = event.dataTransfer.getData('text/plain') || draggingItemId
                const sourceColumnId = draggingFromColumnId ?? (droppedItemId ? findColumnIdForItem(droppedItemId) : null)

                if (droppedItemId && sourceColumnId) {
                  void moveItem(droppedItemId, sourceColumnId, column.id)
                } else {
                  clearDragState()
                }
              }}
            >
              {column.items.length > 0 ? (
                column.items.map((item) => {
                  const itemId = getItemId(item)
                  const itemLabel = getItemLabel?.(item) ?? 'card'

                  return renderCard(item, {
                    columnId: column.id,
                    dragging: draggingItemId === itemId,
                    dragHandleProps: {
                      draggable: true,
                      onDragStart: startDrag(itemId, column.id),
                      onDragEnd: endDrag,
                      onKeyDown: (event) => {
                        if (event.key === 'Escape') {
                          clearDragState()
                        }
                      },
                      'aria-grabbed': draggingItemId === itemId,
                      'aria-label': `Drag ${itemLabel}`,
                      title: `Drag ${itemLabel}`,
                    },
                    moveToColumn: (nextColumnId: TColumnId) => {
                      void moveItem(itemId, column.id, nextColumnId)
                    },
                  })
                })
              ) : column.emptyState ? (
                column.emptyState
              ) : (
                <KanbanEmptyState
                  title={emptyStateTitle}
                  description={emptyStateDescription}
                  action={emptyStateAction}
                  icon={emptyStateIcon}
                />
              )}
            </KanbanColumn>
          )
        })}
      </div>
    </ScrollArea>
  )
}
